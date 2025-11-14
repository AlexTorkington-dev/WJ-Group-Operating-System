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
   */
  async createPasswordResetToken(userId: string): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);

    await storage.createPasswordResetToken({
      userId,
      token,
      expiresAt,
    });

    return token;
  },

  /**
   * Verify and use a password reset token
   */
  async verifyPasswordResetToken(token: string): Promise<string | null> {
    const resetToken = await storage.getPasswordResetTokenByToken(token);
    
    if (!resetToken) return null;

    const now = new Date();
    if (now > new Date(resetToken.expiresAt)) {
      await storage.deletePasswordResetToken(resetToken.id);
      return null;
    }

    return resetToken.userId;
  },

  /**
   * Delete a password reset token after use
   */
  async deletePasswordResetToken(token: string): Promise<void> {
    const resetToken = await storage.getPasswordResetTokenByToken(token);
    if (resetToken) {
      await storage.deletePasswordResetToken(resetToken.id);
    }
  },
};
