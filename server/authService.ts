import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { storage } from './storage';

const SALT_ROUNDS = 12;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const RESET_TOKEN_EXPIRY_MS = 60 * 60 * 1000; // 1 hour

export interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
}

export const authService = {
  /**
   * Hash a password using bcrypt
   */
  async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, SALT_ROUNDS);
  },

  /**
   * Verify a password against a hash
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash);
  },

  /**
   * Validate password strength
   */
  validatePassword(password: string): PasswordValidationResult {
    const errors: string[] = [];

    if (!password || password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  },

  /**
   * Check if an account is locked due to failed login attempts
   */
  async isAccountLocked(userId: string): Promise<boolean> {
    const user = await storage.getUser(userId);
    if (!user || !user.accountLockedUntil) return false;

    const now = new Date();
    const lockedUntil = new Date(user.accountLockedUntil);

    if (now < lockedUntil) {
      return true;
    }

    // Lock period has expired, reset failed attempts
    await storage.updateUser(userId, {
      failedLoginAttempts: 0,
      accountLockedUntil: null,
    });

    return false;
  },

  /**
   * Record a failed login attempt
   */
  async recordFailedLogin(userId: string): Promise<void> {
    const user = await storage.getUser(userId);
    if (!user) return;

    const attempts = (user.failedLoginAttempts || 0) + 1;
    const updates: any = {
      failedLoginAttempts: attempts,
    };

    if (attempts >= MAX_LOGIN_ATTEMPTS) {
      updates.accountLockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
    }

    await storage.updateUser(userId, updates);
  },

  /**
   * Record a successful login
   */
  async recordSuccessfulLogin(userId: string): Promise<void> {
    await storage.updateUser(userId, {
      failedLoginAttempts: 0,
      accountLockedUntil: null,
      lastLoginAt: new Date(),
    });
  },

  /**
   * Generate a password reset token
   * Returns the plain token to send to user (not stored in DB)
   */
  async createPasswordResetToken(userId: string): Promise<string> {
    // Delete any existing reset tokens for this user
    await storage.deletePasswordResetTokensByUserId(userId);

    // Generate random token
    const plainToken = crypto.randomBytes(32).toString('hex');
    
    // Hash the token before storing
    const tokenHash = await this.hashPassword(plainToken);
    const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);

    await storage.createPasswordResetToken({
      userId,
      token: tokenHash, // Store only the hash
      expiresAt,
    });

    // Return plain token to send to user
    return plainToken;
  },

  /**
   * Verify and use a password reset token
   */
  async verifyPasswordResetToken(plainToken: string): Promise<string | null> {
    // Get all non-expired reset tokens (we'll need to check each hash)
    const allTokens = await storage.getAllPasswordResetTokens();
    
    const now = new Date();
    
    // Find matching token by comparing hashes
    for (const resetToken of allTokens) {
      // Skip expired tokens
      if (now > new Date(resetToken.expiresAt)) {
        await storage.deletePasswordResetToken(resetToken.id);
        continue;
      }

      // Check if this token matches the provided plain token
      const matches = await this.verifyPassword(plainToken, resetToken.token);
      if (matches) {
        return resetToken.userId;
      }
    }

    return null;
  },

  /**
   * Delete a password reset token after use
   */
  async deletePasswordResetToken(plainToken: string): Promise<void> {
    const userId = await this.verifyPasswordResetToken(plainToken);
    if (userId) {
      await storage.deletePasswordResetTokensByUserId(userId);
    }
  },
};
