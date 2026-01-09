import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupLocalAuth, isAuthenticated, isAdmin } from "./localAuth";
import { authService } from "./authService";
import passport from "passport";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import { 
  insertCompanySchema,
  insertContactSchema,
  insertDealSchema,
  insertActivitySchema,
  insertOrderSchema,
  insertQualityIssueSchema,
  insertSalesFunnelEntrySchema,
  insertFireSalesFunnelEntrySchema,
  insertCompanyFileSchema,
  insertDealDocumentSchema,
  insertProductSchema,
  insertPriceListSchema,
  insertPriceListItemSchema,
  insertQuoteSchema,
  insertQuoteLineItemSchema,
  insertTrussCostingSchema,
  insertTrussCostingTimberItemSchema,
  insertTrussCostingNailPlateSchema,
  insertTrussCostingMachineOpSchema,
  insertIBeamCostingSchema,
  insertIBeamCostingRailItemSchema,
  insertIBeamCostingOsbItemSchema,
  insertIBeamCostingLabourSchema,
  insertIBeamCostingResinSchema,
  insertTransportVehicleSchema,
  insertTransportDriverSchema,
  insertTransportJourneySchema,
  insertTransportMaintenanceSchema,
  insertTrainingCategorySchema,
  insertTrainingCourseSchema,
  insertHrEmployeeSchema,
  insertEmployeeTrainingRecordSchema,
  insertCostingProductSchema,
  insertCostingCostHistorySchema,
  insertCostingCustomerPricingSchema,
  vehicleAverageSpeeds,
  type VehicleType,
} from "@shared/schema";
import { readFile } from "fs/promises";
import { parse } from "csv-parse/sync";
import { db } from "./db";
import { companies, contacts, deals, activities } from "@shared/schema";
import { sql, ilike } from "drizzle-orm";
import multer from "multer";
import PDFDocument from "pdfkit";
import { calculateTrussCosting, prepareSavePayload } from "./services/costing";
import type { TrussCostingInput, CostingReferenceData } from "@shared/costing";

const upload = multer({ storage: multer.memoryStorage() });

// Rate limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: 'Too many login attempts, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 registrations per hour
  message: 'Too many accounts created, please try again later',
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupLocalAuth(app);

  // Auth routes
  app.post('/api/auth/register', registerLimiter, async (req, res) => {
    try {
      const { email, password, firstName, lastName } = req.body;

      // Validate inputs
      if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
      }

      // Validate password strength
      const passwordValidation = authService.validatePassword(password);
      if (!passwordValidation.valid) {
        return res.status(400).json({ 
          message: 'Password does not meet requirements', 
          errors: passwordValidation.errors 
        });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: 'Email already registered' });
      }

      // Hash password
      const passwordHash = await authService.hashPassword(password);

      // Create user
      const user = await storage.upsertUser({
        email,
        passwordHash,
        firstName: firstName || null,
        lastName: lastName || null,
        role: 'user',
      });

      // Log user in automatically
      req.login({ id: user.id, email: user.email!, role: user.role }, (err) => {
        if (err) {
          console.error('Error logging in after registration:', err);
          return res.status(500).json({ message: 'Registration successful but login failed' });
        }
        
        res.json({ 
          message: 'Registration successful',
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
          }
        });
      });
    } catch (error) {
      console.error('Error registering user:', error);
      res.status(500).json({ message: 'Failed to register user' });
    }
  });

  app.post('/api/auth/login', authLimiter, (req, res, next) => {
    passport.authenticate('local', (err: any, user: any, info: any) => {
      if (err) {
        return res.status(500).json({ message: 'Login error' });
      }
      
      if (!user) {
        return res.status(401).json({ message: info?.message || 'Invalid credentials' });
      }

      req.login(user, (loginErr) => {
        if (loginErr) {
          return res.status(500).json({ message: 'Login failed' });
        }

        res.json({
          message: 'Login successful',
          user: {
            id: user.id,
            email: user.email,
            role: user.role,
          }
        });
      });
    })(req, res, next);
  });

  app.post('/api/auth/logout', (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: 'Logout failed' });
      }
      res.json({ message: 'Logout successful' });
    });
  });

  // Self-service password reset - generates reset link for user
  // Returns the link directly since there's no email service configured
  app.post('/api/auth/request-reset', authLimiter, async (req, res) => {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({ message: 'Email is required' });
      }

      // Get user by email
      const user = await storage.getUserByEmail(email);
      if (!user) {
        // Don't reveal whether email exists or not (security)
        return res.json({ 
          message: 'If an account exists with this email, a reset link will be displayed below.',
          resetUrl: null 
        });
      }

      // Generate reset token
      const token = await authService.createPasswordResetToken(user.id);

      // Build reset URL from request (works in any deployment)
      const protocol = req.protocol;
      const host = req.get('host');
      const baseUrl = `${protocol}://${host}`;
      const resetUrl = `${baseUrl}/reset-password?token=${token}`;

      res.json({ 
        message: 'Password reset link generated successfully. Copy the link below and open it in your browser.',
        resetUrl,
      });
    } catch (error) {
      console.error('Error requesting password reset:', error);
      res.status(500).json({ message: 'Failed to request password reset' });
    }
  });

  app.get('/api/auth/verify-reset/:token', async (req, res) => {
    try {
      const { token } = req.params;

      if (!token) {
        return res.status(400).json({ message: 'Token is required' });
      }

      // Verify token
      const userId = await authService.verifyPasswordResetToken(token);
      
      if (!userId) {
        return res.status(400).json({ message: 'Invalid or expired reset token' });
      }

      // Get user info (without password hash)
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json({ 
        valid: true,
        email: user.email,
      });
    } catch (error) {
      console.error('Error verifying reset token:', error);
      res.status(500).json({ message: 'Failed to verify reset token' });
    }
  });

  app.post('/api/auth/reset-password', authLimiter, async (req, res) => {
    try {
      const { token, password } = req.body;

      if (!token || !password) {
        return res.status(400).json({ message: 'Token and password are required' });
      }

      // Validate password strength
      const passwordValidation = authService.validatePassword(password);
      if (!passwordValidation.valid) {
        return res.status(400).json({ 
          message: 'Password does not meet requirements', 
          errors: passwordValidation.errors 
        });
      }

      // Verify token
      const userId = await authService.verifyPasswordResetToken(token);
      if (!userId) {
        return res.status(400).json({ message: 'Invalid or expired reset token' });
      }

      // Hash new password
      const passwordHash = await authService.hashPassword(password);

      // Update user password and clear failed login attempts
      await storage.updateUser(userId, {
        passwordHash,
        failedLoginAttempts: 0,
        accountLockedUntil: null,
      });

      // Delete the used token
      await authService.deletePasswordResetToken(token);

      res.json({ message: 'Password reset successful' });
    } catch (error) {
      console.error('Error resetting password:', error);
      res.status(500).json({ message: 'Failed to reset password' });
    }
  });

  // Admin route to generate password reset link for any user
  app.post('/api/admin/generate-reset-link', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { userId } = req.body;

      if (!userId) {
        return res.status(400).json({ message: 'User ID is required' });
      }

      // Verify user exists
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Generate reset token
      const token = await authService.createPasswordResetToken(userId);

      // Generate full reset URL
      const resetUrl = `${req.protocol}://${req.get('host')}/reset-password?token=${token}`;

      res.json({ 
        message: 'Password reset link generated successfully',
        token,
        resetUrl,
        email: user.email,
      });
    } catch (error) {
      console.error('Error generating reset link:', error);
      res.status(500).json({ message: 'Failed to generate reset link' });
    }
  });

  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      res.json({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Generate JWT token for ComplySure iframe authentication (SSO flow via postMessage)
  app.get('/api/auth/complysure-token', isAuthenticated, async (req: any, res) => {
    try {
      const secret = process.env.COMPLYSURE_JWT_SECRET;
      if (!secret) {
        console.error('COMPLYSURE_JWT_SECRET not configured');
        return res.status(500).json({ message: 'ComplySure integration not configured' });
      }

      // Debug: Log secret info (not the actual secret)
      console.log('ComplySure secret check - length:', secret.length, 'starts with:', secret.substring(0, 8));

      // Check if secret is hex encoded (64 hex chars = 32 bytes)
      // If so, decode to raw bytes for proper HS256 signing
      let signingSecret: string | Buffer = secret;
      if (secret.length === 64 && /^[a-fA-F0-9]+$/.test(secret)) {
        signingSecret = Buffer.from(secret, 'hex');
        console.log('Using hex-decoded secret (32 bytes)');
      } else {
        console.log('Using secret as-is');
      }

      const userId = req.user.id;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Create JWT payload per ComplySure SSO specification
      const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email;
      const payload = {
        iss: 'complysure-parent',           // Required issuer - must match exactly
        sub: user.id.toString(),            // User's unique ID
        email: user.email,                  // Required
        name: fullName,                     // Full name
        org_name: 'WJ Group',               // Organisation name
        roles: [user.role || 'admin'],      // Role as array: admin, manager, or viewer
      };

      // Sign token with 1 hour expiration using HS256
      const token = jwt.sign(payload, signingSecret, { 
        expiresIn: '1h',
        algorithm: 'HS256'
      });

      console.log('Generated ComplySure SSO token for user:', user.email);

      // Return token for frontend to send via postMessage
      res.json({ token });
    } catch (error) {
      console.error('Error generating ComplySure token:', error);
      res.status(500).json({ message: 'Failed to generate token' });
    }
  });

  // Admin user management routes
  app.post('/api/admin/users', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { email, firstName, lastName, role } = req.body;

      if (!email) {
        return res.status(400).json({ message: 'Email is required' });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: 'A user with this email already exists' });
      }

      // Create user without password - they'll need to use password reset
      const user = await storage.upsertUser({
        email,
        firstName: firstName || null,
        lastName: lastName || null,
        role: role || 'user',
      });

      // Generate password reset token so they can set their password
      const token = await authService.createPasswordResetToken(user.id);
      const resetUrl = `${req.protocol}://${req.get('host')}/reset-password?token=${token}`;

      res.json({
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
        },
        resetUrl,
        message: 'User created successfully. Share the reset URL with them to set their password.',
      });
    } catch (error) {
      console.error('Error creating user:', error);
      res.status(500).json({ message: 'Failed to create user' });
    }
  });

  app.put('/api/admin/users/:id/role', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { role } = req.body;

      if (!role || !['user', 'admin'].includes(role)) {
        return res.status(400).json({ message: 'Valid role (user or admin) is required' });
      }

      // Prevent admin from removing their own admin access
      if (id === req.user.id && role !== 'admin') {
        return res.status(400).json({ message: 'You cannot remove your own admin access' });
      }

      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      const updatedUser = await storage.updateUser(id, { role });

      res.json({
        id: updatedUser.id,
        email: updatedUser.email,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        role: updatedUser.role,
      });
    } catch (error) {
      console.error('Error updating user role:', error);
      res.status(500).json({ message: 'Failed to update user role' });
    }
  });

  app.put('/api/admin/users/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { firstName, lastName, email } = req.body;

      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // If email is being changed, check it's not taken
      if (email && email !== user.email) {
        const existingUser = await storage.getUserByEmail(email);
        if (existingUser) {
          return res.status(400).json({ message: 'A user with this email already exists' });
        }
      }

      const updatedUser = await storage.updateUser(id, {
        firstName: firstName !== undefined ? firstName : user.firstName,
        lastName: lastName !== undefined ? lastName : user.lastName,
        email: email !== undefined ? email : user.email,
      });

      res.json({
        id: updatedUser.id,
        email: updatedUser.email,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        role: updatedUser.role,
      });
    } catch (error) {
      console.error('Error updating user:', error);
      res.status(500).json({ message: 'Failed to update user' });
    }
  });

  app.delete('/api/admin/users/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;

      // Prevent admin from deleting themselves
      if (id === req.user.id) {
        return res.status(400).json({ message: 'You cannot delete your own account' });
      }

      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Soft delete by clearing sensitive data and marking inactive
      await storage.updateUser(id, {
        passwordHash: null,
        email: `deleted_${Date.now()}_${user.email}`,
      });

      res.json({ message: 'User deleted successfully' });
    } catch (error) {
      console.error('Error deleting user:', error);
      res.status(500).json({ message: 'Failed to delete user' });
    }
  });

  // User routes
  app.get('/api/users', isAuthenticated, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      // Sort users alphabetically by name
      const sortedUsers = users.sort((a, b) => {
        const nameA = `${a.firstName || ''} ${a.lastName || ''}`.trim().toLowerCase();
        const nameB = `${b.firstName || ''} ${b.lastName || ''}`.trim().toLowerCase();
        return nameA.localeCompare(nameB);
      });
      res.json(sortedUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.get('/api/users/with-deals', isAuthenticated, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      // Sort users alphabetically by name
      const sortedUsers = users.sort((a, b) => {
        const nameA = `${a.firstName || ''} ${a.lastName || ''}`.trim().toLowerCase();
        const nameB = `${b.firstName || ''} ${b.lastName || ''}`.trim().toLowerCase();
        return nameA.localeCompare(nameB);
      });
      res.json(sortedUsers);
    } catch (error) {
      console.error("Error fetching users with deals:", error);
      res.status(500).json({ message: "Failed to fetch users with deals" });
    }
  });

  // Company routes
  app.get('/api/companies', isAuthenticated, async (req, res) => {
    try {
      const companies = await storage.getAllCompanies();
      res.json(companies);
    } catch (error) {
      console.error("Error fetching companies:", error);
      res.status(500).json({ message: "Failed to fetch companies" });
    }
  });

  app.get('/api/companies/:id', isAuthenticated, async (req, res) => {
    try {
      const company = await storage.getCompany(req.params.id);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.json(company);
    } catch (error) {
      console.error("Error fetching company:", error);
      res.status(500).json({ message: "Failed to fetch company" });
    }
  });

  app.post('/api/companies', isAuthenticated, async (req: any, res) => {
    try {
      const validated = insertCompanySchema.parse(req.body);
      const userId = req.user.id;
      const company = await storage.createCompany({
        ...validated,
        createdById: userId,
      });
      res.json(company);
    } catch (error: any) {
      console.error("Error creating company:", error);
      res.status(400).json({ message: error.message || "Failed to create company" });
    }
  });

  app.put('/api/companies/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertCompanySchema.partial().parse(req.body);
      const company = await storage.updateCompany(req.params.id, validated);
      res.json(company);
    } catch (error: any) {
      console.error("Error updating company:", error);
      if (error.message === "Company not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update company" });
    }
  });

  app.delete('/api/companies/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteCompany(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting company:", error);
      if (error.message === "Company not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete company" });
    }
  });

  app.get('/api/companies/:id/details', isAuthenticated, async (req, res) => {
    try {
      const details = await storage.getCompanyWithDetails(req.params.id);
      if (!details) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.json(details);
    } catch (error) {
      console.error("Error fetching company details:", error);
      res.status(500).json({ message: "Failed to fetch company details" });
    }
  });

  app.get('/api/companies/:id/files', isAuthenticated, async (req, res) => {
    try {
      const company = await storage.getCompany(req.params.id);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }
      
      const files = await storage.getCompanyFiles(req.params.id);
      res.json(files);
    } catch (error) {
      console.error("Error fetching company files:", error);
      res.status(500).json({ message: "Failed to fetch company files" });
    }
  });

  app.post('/api/companies/:id/files', isAuthenticated, async (req: any, res) => {
    try {
      const company = await storage.getCompany(req.params.id);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }

      const result = insertCompanyFileSchema.safeParse({
        ...req.body,
        companyId: req.params.id,
        uploadedById: req.user.id,
        fileSize: typeof req.body.fileSize === 'string' ? parseInt(req.body.fileSize, 10) : req.body.fileSize,
      });
      
      if (!result.success) {
        return res.status(400).json({ message: "Invalid file data", errors: result.error.errors });
      }

      const file = await storage.createCompanyFile(result.data);
      res.status(201).json(file);
    } catch (error) {
      console.error("Error creating company file:", error);
      res.status(500).json({ message: "Failed to create company file" });
    }
  });

  app.delete('/api/companies/:companyId/files/:fileId', isAuthenticated, async (req, res) => {
    try {
      const file = await storage.getCompanyFile(req.params.fileId);
      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }
      
      if (file.companyId !== req.params.companyId) {
        return res.status(404).json({ message: "File not found" });
      }

      await storage.deleteCompanyFile(req.params.fileId);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting company file:", error);
      if (error.message === "Company file not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete company file" });
    }
  });

  // Contact routes
  app.get('/api/contacts', isAuthenticated, async (req, res) => {
    try {
      const contacts = await storage.getAllContacts();
      res.json(contacts);
    } catch (error) {
      console.error("Error fetching contacts:", error);
      res.status(500).json({ message: "Failed to fetch contacts" });
    }
  });

  app.get('/api/contacts/:id', isAuthenticated, async (req, res) => {
    try {
      const contact = await storage.getContact(req.params.id);
      if (!contact) {
        return res.status(404).json({ message: "Contact not found" });
      }
      res.json(contact);
    } catch (error) {
      console.error("Error fetching contact:", error);
      res.status(500).json({ message: "Failed to fetch contact" });
    }
  });

  app.post('/api/contacts', isAuthenticated, async (req: any, res) => {
    try {
      const validated = insertContactSchema.parse(req.body);
      const userId = req.user.id;
      const contact = await storage.createContact({
        ...validated,
        createdById: userId,
      });
      res.json(contact);
    } catch (error: any) {
      console.error("Error creating contact:", error);
      res.status(400).json({ message: error.message || "Failed to create contact" });
    }
  });

  app.put('/api/contacts/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertContactSchema.partial().parse(req.body);
      const contact = await storage.updateContact(req.params.id, validated);
      res.json(contact);
    } catch (error: any) {
      console.error("Error updating contact:", error);
      if (error.message === "Contact not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update contact" });
    }
  });

  app.delete('/api/contacts/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteContact(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting contact:", error);
      if (error.message === "Contact not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete contact" });
    }
  });

  // Deal routes
  app.get('/api/deals', isAuthenticated, async (req, res) => {
    try {
      const deals = await storage.getAllDeals();
      res.json(deals);
    } catch (error) {
      console.error("Error fetching deals:", error);
      res.status(500).json({ message: "Failed to fetch deals" });
    }
  });

  app.get('/api/deals/recent', isAuthenticated, async (req, res) => {
    try {
      const deals = await storage.getRecentDeals(5);
      res.json(deals);
    } catch (error) {
      console.error("Error fetching recent deals:", error);
      res.status(500).json({ message: "Failed to fetch recent deals" });
    }
  });

  app.get('/api/deals/:id', isAuthenticated, async (req, res) => {
    try {
      const deal = await storage.getDeal(req.params.id);
      if (!deal) {
        return res.status(404).json({ message: "Deal not found" });
      }
      res.json(deal);
    } catch (error) {
      console.error("Error fetching deal:", error);
      res.status(500).json({ message: "Failed to fetch deal" });
    }
  });

  app.post('/api/deals', isAuthenticated, async (req, res) => {
    try {
      const validated = insertDealSchema.parse(req.body);
      const deal = await storage.createDeal(validated);
      res.json(deal);
    } catch (error: any) {
      console.error("Error creating deal:", error);
      res.status(400).json({ message: error.message || "Failed to create deal" });
    }
  });

  app.put('/api/deals/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertDealSchema.partial().parse(req.body);
      const deal = await storage.updateDeal(req.params.id, validated);
      res.json(deal);
    } catch (error: any) {
      console.error("Error updating deal:", error);
      if (error.message === "Deal not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update deal" });
    }
  });

  // Upload quotation to deal (multipart file upload)
  app.post('/api/deals/:id/quotation/upload', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      const deal = await storage.getDeal(req.params.id);
      if (!deal) {
        return res.status(404).json({ message: "Deal not found" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // Validate file size (max 10MB)
      const maxSize = 10 * 1024 * 1024;
      if (req.file.size > maxSize) {
        return res.status(400).json({ message: "File size must be less than 10MB" });
      }

      // Validate file type
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ];

      if (!allowedTypes.includes(req.file.mimetype)) {
        return res.status(400).json({ message: "File type not supported. Please upload PDF, Word, or Excel files" });
      }

      // Upload to object storage
      const { Client } = await import('@replit/object-storage');
      const client = new Client({
        bucketId: process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID
      });
      
      const fileName = `${Date.now()}-${req.file.originalname}`;
      const filePath = `.private/quotations/${fileName}`;
      
      // Upload using Buffer directly
      const { ok, error } = await client.uploadFromBytes(filePath, req.file.buffer);
      
      if (!ok) {
        console.error("Error uploading to storage:", error);
        return res.status(500).json({ message: "Failed to upload file to storage" });
      }

      // Update deal with file metadata
      const updatedDeal = await storage.updateDeal(req.params.id, {
        quotationFileName: req.file.originalname,
        quotationFileUrl: filePath,
        quotationFileSize: req.file.size,
        quotationFileType: req.file.mimetype,
        quotationUploadedAt: new Date(),
      });

      res.json(updatedDeal);
    } catch (error) {
      console.error("Error uploading quotation:", error);
      res.status(500).json({ message: "Failed to upload quotation" });
    }
  });

  // Download quotation file
  app.get('/api/deals/:id/quotation/download', isAuthenticated, async (req, res) => {
    try {
      const deal = await storage.getDeal(req.params.id);
      if (!deal) {
        return res.status(404).json({ message: "Deal not found" });
      }

      if (!deal.quotationFileUrl) {
        return res.status(404).json({ message: "No quotation file attached" });
      }

      // Import object storage client
      const { Client } = await import('@replit/object-storage');
      const client = new Client({
        bucketId: process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID
      });

      // Download file from object storage
      const { ok, value, error } = await client.downloadAsBytes(deal.quotationFileUrl);
      
      if (!ok || !value) {
        console.error("Error downloading file:", error);
        return res.status(500).json({ message: "Failed to download file" });
      }

      // Send file to client
      const contentType = deal.quotationFileType || 'application/octet-stream';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${deal.quotationFileName}"`);
      res.send(value);
    } catch (error) {
      console.error("Error downloading quotation:", error);
      res.status(500).json({ message: "Failed to download quotation" });
    }
  });

  // Deal Documents endpoints
  app.get('/api/deals/:id/documents', isAuthenticated, async (req, res) => {
    try {
      const documents = await storage.getDealDocuments(req.params.id);
      res.json(documents);
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ message: "Failed to fetch documents" });
    }
  });

  app.post('/api/deals/:id/documents/upload', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      const deal = await storage.getDeal(req.params.id);
      if (!deal) {
        return res.status(404).json({ message: "Deal not found" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { documentType } = req.body;
      if (!documentType) {
        return res.status(400).json({ message: "Document type is required" });
      }

      // Validate file size (max 10MB)
      const maxSize = 10 * 1024 * 1024;
      if (req.file.size > maxSize) {
        return res.status(400).json({ message: "File size must be less than 10MB" });
      }

      // Validate file type
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ];

      if (!allowedTypes.includes(req.file.mimetype)) {
        return res.status(400).json({ message: "File type not supported. Please upload PDF, Word, or Excel files" });
      }

      // Upload to object storage
      const { Client } = await import('@replit/object-storage');
      const client = new Client({
        bucketId: process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID
      });
      
      const fileName = `${Date.now()}-${req.file.originalname}`;
      const filePath = `.private/deal-documents/${req.params.id}/${fileName}`;
      
      const { ok, error } = await client.uploadFromBytes(filePath, req.file.buffer);
      
      if (!ok) {
        console.error("Error uploading to storage:", error);
        return res.status(500).json({ message: "Failed to upload file to storage" });
      }

      // Create document record
      const document = await storage.createDealDocument({
        dealId: req.params.id,
        documentType,
        fileName: req.file.originalname,
        fileUrl: filePath,
        fileSize: req.file.size,
        fileType: req.file.mimetype,
        uploadedById: req.user.id,
      });

      res.json(document);
    } catch (error) {
      console.error("Error uploading document:", error);
      res.status(500).json({ message: "Failed to upload document" });
    }
  });

  app.get('/api/deals/:id/documents/:docId/download', isAuthenticated, async (req, res) => {
    try {
      const document = await storage.getDealDocument(req.params.docId);
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }

      const { Client } = await import('@replit/object-storage');
      const client = new Client({
        bucketId: process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID
      });

      const { ok, value, error } = await client.downloadAsBytes(document.fileUrl);
      
      if (!ok || !value) {
        console.error("Error downloading file:", error);
        return res.status(500).json({ message: "Failed to download file" });
      }

      const contentType = document.fileType || 'application/octet-stream';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${document.fileName}"`);
      res.send(value);
    } catch (error) {
      console.error("Error downloading document:", error);
      res.status(500).json({ message: "Failed to download document" });
    }
  });

  app.delete('/api/deals/:id/documents/:docId', isAuthenticated, async (req, res) => {
    try {
      const document = await storage.getDealDocument(req.params.docId);
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }

      // Delete file from object storage
      try {
        const { Client } = await import('@replit/object-storage');
        const client = new Client({
          bucketId: process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID
        });
        await client.delete(document.fileUrl);
      } catch (error) {
        console.error("Error deleting file from storage:", error);
      }

      // Delete document record
      await storage.deleteDealDocument(req.params.docId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting document:", error);
      res.status(500).json({ message: "Failed to delete document" });
    }
  });

  // Delete quotation from deal
  app.delete('/api/deals/:id/quotation', isAuthenticated, async (req, res) => {
    try {
      const deal = await storage.getDeal(req.params.id);
      if (!deal) {
        return res.status(404).json({ message: "Deal not found" });
      }

      // Delete file from object storage if it exists
      if (deal.quotationFileUrl) {
        try {
          const { Client } = await import('@replit/object-storage');
          const client = new Client({
            bucketId: process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID
          });
          await client.delete(deal.quotationFileUrl);
        } catch (error) {
          console.error("Error deleting file from storage:", error);
        }
      }

      const updatedDeal = await storage.updateDeal(req.params.id, {
        quotationFileName: null,
        quotationFileUrl: null,
        quotationFileSize: null,
        quotationFileType: null,
        quotationUploadedAt: null,
      });

      res.json(updatedDeal);
    } catch (error) {
      console.error("Error deleting quotation:", error);
      res.status(500).json({ message: "Failed to delete quotation" });
    }
  });

  app.delete('/api/deals/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteDeal(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting deal:", error);
      if (error.message === "Deal not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete deal" });
    }
  });

  // Deal stage history route
  app.get('/api/deals/:id/stage-history', isAuthenticated, async (req, res) => {
    try {
      const history = await storage.getDealStageHistory(req.params.id);
      res.json(history);
    } catch (error) {
      console.error("Error fetching deal stage history:", error);
      res.status(500).json({ message: "Failed to fetch stage history" });
    }
  });

  // Activity routes
  app.get('/api/activities', isAuthenticated, async (req, res) => {
    try {
      const { dealId, companyId, contactId } = req.query;
      let activities = await storage.getAllActivities();
      
      // Filter by dealId if provided
      if (dealId && typeof dealId === 'string') {
        activities = activities.filter(a => a.dealId === dealId);
      }
      
      // Filter by companyId if provided
      if (companyId && typeof companyId === 'string') {
        activities = activities.filter(a => a.companyId === companyId);
      }
      
      // Filter by contactId if provided
      if (contactId && typeof contactId === 'string') {
        activities = activities.filter(a => a.contactId === contactId);
      }
      
      res.json(activities);
    } catch (error) {
      console.error("Error fetching activities:", error);
      res.status(500).json({ message: "Failed to fetch activities" });
    }
  });

  app.get('/api/activities/recent', isAuthenticated, async (req, res) => {
    try {
      const activities = await storage.getRecentActivities(5);
      res.json(activities);
    } catch (error) {
      console.error("Error fetching recent activities:", error);
      res.status(500).json({ message: "Failed to fetch recent activities" });
    }
  });

  app.get('/api/activities/:id', isAuthenticated, async (req, res) => {
    try {
      const activity = await storage.getActivity(req.params.id);
      if (!activity) {
        return res.status(404).json({ message: "Activity not found" });
      }
      res.json(activity);
    } catch (error) {
      console.error("Error fetching activity:", error);
      res.status(500).json({ message: "Failed to fetch activity" });
    }
  });

  app.post('/api/activities', isAuthenticated, async (req, res) => {
    try {
      const validated = insertActivitySchema.parse(req.body);
      const activity = await storage.createActivity(validated);
      res.json(activity);
    } catch (error: any) {
      console.error("Error creating activity:", error);
      res.status(400).json({ message: error.message || "Failed to create activity" });
    }
  });

  app.put('/api/activities/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertActivitySchema.partial().parse(req.body);
      const activity = await storage.updateActivity(req.params.id, validated);
      res.json(activity);
    } catch (error: any) {
      console.error("Error updating activity:", error);
      if (error.message === "Activity not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update activity" });
    }
  });

  // PATCH endpoint for partial updates (same as PUT)
  app.patch('/api/activities/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertActivitySchema.partial().parse(req.body);
      const activity = await storage.updateActivity(req.params.id, validated);
      res.json(activity);
    } catch (error: any) {
      console.error("Error updating activity:", error);
      if (error.message === "Activity not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update activity" });
    }
  });

  app.delete('/api/activities/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteActivity(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting activity:", error);
      if (error.message === "Activity not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete activity" });
    }
  });

  // Order routes (Sales Funnel)
  app.get('/api/orders', isAuthenticated, async (req, res) => {
    try {
      const orders = await storage.getAllOrders();
      res.json(orders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.get('/api/orders/:id', isAuthenticated, async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Error fetching order:", error);
      res.status(500).json({ message: "Failed to fetch order" });
    }
  });

  app.post('/api/orders', isAuthenticated, async (req, res) => {
    try {
      const validated = insertOrderSchema.parse(req.body);
      const order = await storage.createOrder(validated);
      res.json(order);
    } catch (error: any) {
      console.error("Error creating order:", error);
      res.status(400).json({ message: error.message || "Failed to create order" });
    }
  });

  app.put('/api/orders/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertOrderSchema.partial().parse(req.body);
      const order = await storage.updateOrder(req.params.id, validated);
      res.json(order);
    } catch (error: any) {
      console.error("Error updating order:", error);
      if (error.message === "Order not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update order" });
    }
  });

  app.delete('/api/orders/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteOrder(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting order:", error);
      if (error.message === "Order not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete order" });
    }
  });

  // Quality Issue routes
  app.get('/api/quality-issues', isAuthenticated, async (req, res) => {
    try {
      const issues = await storage.getAllQualityIssues();
      res.json(issues);
    } catch (error) {
      console.error("Error fetching quality issues:", error);
      res.status(500).json({ message: "Failed to fetch quality issues" });
    }
  });

  app.get('/api/quality-issues/recent', isAuthenticated, async (req, res) => {
    try {
      const issues = await storage.getRecentQualityIssues(5);
      res.json(issues);
    } catch (error) {
      console.error("Error fetching recent quality issues:", error);
      res.status(500).json({ message: "Failed to fetch recent quality issues" });
    }
  });

  app.get('/api/quality-issues/:id', isAuthenticated, async (req, res) => {
    try {
      const issue = await storage.getQualityIssue(req.params.id);
      if (!issue) {
        return res.status(404).json({ message: "Quality issue not found" });
      }
      res.json(issue);
    } catch (error) {
      console.error("Error fetching quality issue:", error);
      res.status(500).json({ message: "Failed to fetch quality issue" });
    }
  });

  app.post('/api/quality-issues', isAuthenticated, async (req, res) => {
    try {
      const validated = insertQualityIssueSchema.parse(req.body);
      const issue = await storage.createQualityIssue(validated);
      res.json(issue);
    } catch (error: any) {
      console.error("Error creating quality issue:", error);
      res.status(400).json({ message: error.message || "Failed to create quality issue" });
    }
  });

  app.put('/api/quality-issues/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertQualityIssueSchema.partial().parse(req.body);
      const issue = await storage.updateQualityIssue(req.params.id, validated);
      res.json(issue);
    } catch (error: any) {
      console.error("Error updating quality issue:", error);
      if (error.message === "Quality issue not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update quality issue" });
    }
  });

  app.delete('/api/quality-issues/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteQualityIssue(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting quality issue:", error);
      if (error.message === "Quality issue not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete quality issue" });
    }
  });

  // Sales Funnel Entry routes
  app.get('/api/sales-funnel-entries', isAuthenticated, async (req, res) => {
    try {
      const entries = await storage.getAllSalesFunnelEntries();
      res.json(entries);
    } catch (error) {
      console.error("Error fetching sales funnel entries:", error);
      res.status(500).json({ message: "Failed to fetch sales funnel entries" });
    }
  });

  app.get('/api/sales-funnel-entries/:id', isAuthenticated, async (req, res) => {
    try {
      const entry = await storage.getSalesFunnelEntry(req.params.id);
      if (!entry) {
        return res.status(404).json({ message: "Sales funnel entry not found" });
      }
      res.json(entry);
    } catch (error) {
      console.error("Error fetching sales funnel entry:", error);
      res.status(500).json({ message: "Failed to fetch sales funnel entry" });
    }
  });

  app.post('/api/sales-funnel-entries', isAuthenticated, async (req: any, res) => {
    try {
      const validated = insertSalesFunnelEntrySchema.parse(req.body);
      const userId = req.user.id;
      const entry = await storage.createSalesFunnelEntry({
        ...validated as any,
        createdById: userId,
      });
      res.json(entry);
    } catch (error: any) {
      console.error("Error creating sales funnel entry:", error);
      res.status(400).json({ message: error.message || "Failed to create sales funnel entry" });
    }
  });

  app.put('/api/sales-funnel-entries/:id', isAuthenticated, async (req, res) => {
    try {
      console.log("=== PUT /api/sales-funnel-entries/:id ===");
      console.log("Request body:", req.body);
      const validated = insertSalesFunnelEntrySchema.partial().parse(req.body);
      console.log("Validated data:", validated);
      
      // Auto-calculate marginPounds if value or marginPercent is being updated
      if ('value' in validated || 'marginPercent' in validated) {
        console.log("Recalculating marginPounds...");
        // Fetch current entry to get missing values
        const current = await storage.getSalesFunnelEntry(req.params.id);
        if (!current) {
          return res.status(404).json({ message: "Sales funnel entry not found" });
        }
        console.log("Current entry - value:", current.value, "marginPercent:", current.marginPercent, "marginPounds:", current.marginPounds);
        
        const value = validated.value !== undefined ? validated.value : current.value;
        const marginPercent = validated.marginPercent !== undefined ? validated.marginPercent : current.marginPercent;
        console.log("Calculation inputs - value:", value, "marginPercent:", marginPercent);
        
        // Recalculate marginPounds
        validated.marginPounds = Math.round(value * (marginPercent || 0) / 100);
        console.log("Recalculated marginPounds:", validated.marginPounds);
      }
      
      const entry = await storage.updateSalesFunnelEntry(req.params.id, validated);
      console.log("Updated entry returned:", entry);
      res.json(entry);
    } catch (error: any) {
      console.error("Error updating sales funnel entry:", error);
      if (error.message === "Sales funnel entry not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update sales funnel entry" });
    }
  });

  app.delete('/api/sales-funnel-entries/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteSalesFunnelEntry(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting sales funnel entry:", error);
      if (error.message === "Sales funnel entry not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete sales funnel entry" });
    }
  });

  app.post('/api/sales-funnel-entries/:id/link-to-deal', isAuthenticated, async (req, res) => {
    try {
      console.log("=== Link to Deal Route Called ===");
      console.log("Entry ID:", req.params.id);
      console.log("Request body:", req.body);
      const { dealId } = req.body;
      if (!dealId) {
        console.log("ERROR: dealId is missing");
        return res.status(400).json({ message: "dealId is required" });
      }
      console.log("Calling storage.linkSalesFunnelEntryToDeal...");
      const result = await storage.linkSalesFunnelEntryToDeal(req.params.id, dealId);
      console.log("Link successful! Result:", result);
      res.json(result);
    } catch (error: any) {
      console.error("Error linking sales funnel entry to deal:", error);
      res.status(400).json({ message: error.message || "Failed to link sales funnel entry to deal" });
    }
  });

  // Fire Sales Funnel Entry routes
  app.get('/api/fire-sales-funnel-entries', isAuthenticated, async (req, res) => {
    try {
      const entries = await storage.getAllFireSalesFunnelEntries();
      res.json(entries);
    } catch (error) {
      console.error("Error fetching fire sales funnel entries:", error);
      res.status(500).json({ message: "Failed to fetch fire sales funnel entries" });
    }
  });

  app.get('/api/fire-sales-funnel-entries/:id', isAuthenticated, async (req, res) => {
    try {
      const entry = await storage.getFireSalesFunnelEntry(req.params.id);
      if (!entry) {
        return res.status(404).json({ message: "Fire sales funnel entry not found" });
      }
      res.json(entry);
    } catch (error) {
      console.error("Error fetching fire sales funnel entry:", error);
      res.status(500).json({ message: "Failed to fetch fire sales funnel entry" });
    }
  });

  app.post('/api/fire-sales-funnel-entries', isAuthenticated, async (req: any, res) => {
    try {
      const validated = insertFireSalesFunnelEntrySchema.parse(req.body);
      const userId = req.user.id;
      const entry = await storage.createFireSalesFunnelEntry({
        ...validated as any,
        createdById: userId,
      });
      res.json(entry);
    } catch (error: any) {
      console.error("Error creating fire sales funnel entry:", error);
      res.status(400).json({ message: error.message || "Failed to create fire sales funnel entry" });
    }
  });

  app.put('/api/fire-sales-funnel-entries/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertFireSalesFunnelEntrySchema.partial().parse(req.body);
      
      // Auto-calculate marginPounds if value or marginPercent is being updated
      if ('value' in validated || 'marginPercent' in validated) {
        const current = await storage.getFireSalesFunnelEntry(req.params.id);
        if (!current) {
          return res.status(404).json({ message: "Fire sales funnel entry not found" });
        }
        
        const value = validated.value !== undefined ? validated.value : current.value;
        const marginPercent = validated.marginPercent !== undefined ? validated.marginPercent : current.marginPercent;
        validated.marginPounds = Math.round(value * (marginPercent || 0) / 100);
      }
      
      const entry = await storage.updateFireSalesFunnelEntry(req.params.id, validated);
      res.json(entry);
    } catch (error: any) {
      console.error("Error updating fire sales funnel entry:", error);
      if (error.message === "Fire sales funnel entry not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update fire sales funnel entry" });
    }
  });

  app.delete('/api/fire-sales-funnel-entries/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteFireSalesFunnelEntry(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting fire sales funnel entry:", error);
      if (error.message === "Fire sales funnel entry not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete fire sales funnel entry" });
    }
  });

  app.post('/api/fire-sales-funnel-entries/:id/link-to-deal', isAuthenticated, async (req, res) => {
    try {
      const { dealId } = req.body;
      if (!dealId) {
        return res.status(400).json({ message: "dealId is required" });
      }
      const result = await storage.linkFireSalesFunnelEntryToDeal(req.params.id, dealId);
      res.json(result);
    } catch (error: any) {
      console.error("Error linking fire sales funnel entry to deal:", error);
      res.status(400).json({ message: error.message || "Failed to link fire sales funnel entry to deal" });
    }
  });

  // Dashboard stats
  app.get('/api/dashboard/stats', isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Analytics - weekly activity data
  app.get('/api/analytics', isAuthenticated, async (req, res) => {
    try {
      const userId = req.query.userId as string | undefined;
      const analytics = await storage.getAnalytics(userId || null);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // Activity-Revenue Analytics
  app.get('/api/analytics/activity-revenue', isAuthenticated, async (req, res) => {
    try {
      const { companyId, from, to, granularity, includeMargin } = req.query;
      
      const params: {
        companyId?: string;
        from?: Date;
        to?: Date;
        granularity?: 'day' | 'week' | 'month';
        includeMargin?: boolean;
      } = {};

      if (companyId && typeof companyId === 'string') {
        params.companyId = companyId;
      }
      if (from && typeof from === 'string') {
        params.from = new Date(from);
      }
      if (to && typeof to === 'string') {
        params.to = new Date(to);
      }
      if (granularity && (granularity === 'day' || granularity === 'week' || granularity === 'month')) {
        params.granularity = granularity;
      }
      if (includeMargin !== undefined && typeof includeMargin === 'string') {
        params.includeMargin = includeMargin === 'true';
      }

      const analytics = await storage.getActivityRevenueAnalytics(params);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching activity-revenue analytics:", error);
      res.status(500).json({ message: "Failed to fetch activity-revenue analytics" });
    }
  });

  // Activities migration endpoint - imports just the activities data
  app.post('/api/migrate-activities', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      
      // Check if activities migration has already been completed
      const migrationId = 'activities_migration_v1';
      const existingMigration = await db.execute(sql`
        SELECT 1 FROM migrations WHERE id = ${migrationId} LIMIT 1
      `).catch(() => ({ rows: [] }));
      
      if (existingMigration.rows && existingMigration.rows.length > 0) {
        return res.status(400).json({ 
          message: "Activities migration already completed",
          migrationId 
        });
      }

      console.log("=== Starting activities migration ===");
      
      // Read activities CSV
      const activitiesCSV = await readFile('data_migration/activities_export.csv', 'utf-8');
      const activitiesData = parse(activitiesCSV, { columns: true, skip_empty_lines: true }) as any[];
      
      // Helper to parse timestamps (handles both ISO and JavaScript toString formats)
      const parseTimestamp = (timestamp: string | null) => {
        if (!timestamp || timestamp === '') return new Date();
        // JavaScript can parse its own toString() format directly
        const date = new Date(timestamp);
        if (isNaN(date.getTime())) {
          console.error('Invalid date:', timestamp);
          return new Date();
        }
        return date;
      };
      
      // Wrap in transaction
      await db.transaction(async (tx) => {
        console.log("Importing activities...");
        const activitiesToInsert = activitiesData.map((row: any) => ({
          id: row.id,
          type: row.type,
          title: row.title,
          description: row.description || null,
          activityDate: parseTimestamp(row.activityDate),
          companyId: row.companyId || null,
          contactId: row.contactId || null,
          dealId: row.dealId || null,
          userId: null, // Set to null since users weren't migrated to production
          createdAt: parseTimestamp(row.createdAt),
          updatedAt: parseTimestamp(row.updatedAt),
        }));
        
        await tx.insert(activities).values(activitiesToInsert);
        console.log(`Imported ${activitiesToInsert.length} activities`);

        // Record migration completion
        await tx.execute(sql`
          INSERT INTO migrations (id, applied_at) 
          VALUES (${migrationId}, NOW())
          ON CONFLICT (id) DO NOTHING
        `);
        
        console.log("=== Activities migration completed successfully ===");
      });

      res.json({
        success: true,
        message: "Activities migration completed successfully",
        imported: {
          activities: activitiesData.length,
        }
      });
    } catch (error: any) {
      console.error("Activities migration error:", error);
      res.status(500).json({ 
        message: "Activities migration failed - all changes rolled back",
        error: error.message 
      });
    }
  });

  // Migration endpoint - run once to import data from development to production
  app.post('/api/migrate-data', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      
      // Check if migration has already been completed using a ledger approach
      const migrationId = 'initial_data_migration_v1';
      const existingMigration = await db.execute(sql`
        SELECT 1 FROM migrations WHERE id = ${migrationId} LIMIT 1
      `).catch(() => ({ rows: [] }));
      
      if (existingMigration.rows && existingMigration.rows.length > 0) {
        return res.status(400).json({ 
          message: "Migration already completed",
          migrationId 
        });
      }

      console.log("=== Starting data migration ===");
      
      // Read all CSV files first
      const companiesCSV = await readFile('data_migration/companies_export.csv', 'utf-8');
      const contactsCSV = await readFile('data_migration/contacts_export.csv', 'utf-8');
      const dealsCSV = await readFile('data_migration/deals_export.csv', 'utf-8');
      const activitiesCSV = await readFile('data_migration/activities_export.csv', 'utf-8');
      
      const companiesData = parse(companiesCSV, { columns: true, skip_empty_lines: true }) as any[];
      const contactsData = parse(contactsCSV, { columns: true, skip_empty_lines: true }) as any[];
      const dealsData = parse(dealsCSV, { columns: true, skip_empty_lines: true }) as any[];
      const activitiesData = parse(activitiesCSV, { columns: true, skip_empty_lines: true }) as any[];
      
      // Helper to parse timestamps as UTC
      const parseUTCTimestamp = (timestamp: string | null) => {
        if (!timestamp) return new Date();
        // Ensure timezone is treated as UTC by appending 'Z' if not present
        const utcTimestamp = timestamp.includes('Z') ? timestamp : timestamp.replace(' ', 'T') + 'Z';
        return new Date(utcTimestamp);
      };
      
      // Wrap everything in a transaction
      await db.transaction(async (tx) => {
        console.log("Importing companies...");
        const companiesToInsert = companiesData.map((row: any) => ({
          id: row.id,
          name: row.name,
          industry: row.industry || null,
          website: row.website || null,
          phone: row.phone || null,
          address: row.address || null,
          notes: row.notes || null,
          division: row.division || null,
          createdById: row.created_by_id || userId,
          createdAt: parseUTCTimestamp(row.created_at),
          updatedAt: parseUTCTimestamp(row.updated_at),
        }));
        
        await tx.insert(companies).values(companiesToInsert);
        console.log(`Imported ${companiesToInsert.length} companies`);

        console.log("Importing contacts...");
        const contactsToInsert = contactsData.map((row: any) => ({
          id: row.id,
          firstName: row.first_name,
          lastName: row.last_name,
          email: row.email || null,
          phone: row.phone || null,
          position: row.position || null,
          companyId: row.company_id || null,
          notes: row.notes || null,
          division: row.division || null,
          createdById: row.created_by_id || userId,
          createdAt: parseUTCTimestamp(row.created_at),
          updatedAt: parseUTCTimestamp(row.updated_at),
        }));
        
        await tx.insert(contacts).values(contactsToInsert);
        console.log(`Imported ${contactsToInsert.length} contacts`);

        console.log("Importing deals...");
        const dealsToInsert = dealsData.map((row: any) => ({
          id: row.id,
          title: row.title,
          value: parseInt(row.value) || 0,
          stage: row.stage,
          probability: parseInt(row.probability) || 0,
          expectedCloseDate: row.expected_close_date ? parseUTCTimestamp(row.expected_close_date) : null,
          companyId: row.company_id || null,
          contactId: row.contact_id || null,
          ownerId: row.owner_id || null,
          division: row.division || null,
          notes: row.notes || null,
          createdById: row.created_by_id || userId,
          createdAt: parseUTCTimestamp(row.created_at),
          updatedAt: parseUTCTimestamp(row.updated_at),
        }));
        
        await tx.insert(deals).values(dealsToInsert);
        console.log(`Imported ${dealsToInsert.length} deals`);

        console.log("Importing activities...");
        const activitiesToInsert = activitiesData.map((row: any) => ({
          id: row.id,
          type: row.type,
          title: row.title,
          description: row.description || null,
          activityDate: parseUTCTimestamp(row.activityDate),
          companyId: row.companyId || null,
          contactId: row.contactId || null,
          dealId: row.dealId || null,
          userId: row.userId || userId,
          createdAt: parseUTCTimestamp(row.createdAt),
          updatedAt: parseUTCTimestamp(row.updatedAt),
        }));
        
        await tx.insert(activities).values(activitiesToInsert);
        console.log(`Imported ${activitiesToInsert.length} activities`);

        // Record migration completion
        await tx.execute(sql`
          INSERT INTO migrations (id, applied_at) 
          VALUES (${migrationId}, NOW())
          ON CONFLICT (id) DO NOTHING
        `);
        
        console.log("=== Migration completed successfully ===");
      });

      res.json({
        success: true,
        message: "Data migration completed successfully",
        imported: {
          companies: companiesData.length,
          contacts: contactsData.length,
          deals: dealsData.length,
          activities: activitiesData.length,
        }
      });
    } catch (error: any) {
      console.error("Migration error:", error);
      res.status(500).json({ 
        message: "Migration failed - all changes rolled back",
        error: error.message 
      });
    }
  });

  // Import spending data from CSV
  app.post('/api/import/spending', isAuthenticated, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const csvContent = req.file.buffer.toString('utf-8');
      const records = parse<Record<string, string>>(csvContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });

      let successCount = 0;
      const errors: string[] = [];

      for (let i = 0; i < records.length; i++) {
        const row = records[i];
        const rowNum = i + 2; // +2 because of header and 0-index

        try {
          const companyName = row['Company Name'];
          if (!companyName) {
            errors.push(`Row ${rowNum}: Missing company name`);
            continue;
          }

          // Find company by name (case-insensitive)
          const [company] = await db
            .select()
            .from(companies)
            .where(ilike(companies.name, companyName))
            .limit(1);

          if (!company) {
            errors.push(`Row ${rowNum}: Company "${companyName}" not found`);
            continue;
          }

          // Parse spending data
          const currentYearSpend = row['Current Year Spend'];
          const yearlySpending: Record<string, number> = {};
          const productsTreated = row['Products Treated'];
          const productsAntiSlipped = row['Products Anti-Slipped'];

          // Parse current year spend (convert pounds to pence)
          let currentYearSpendPence = 0;
          if (currentYearSpend) {
            const spend = parseFloat(currentYearSpend.replace(/[£,]/g, ''));
            if (!isNaN(spend)) {
              currentYearSpendPence = Math.round(spend * 100);
            }
          }

          // Parse yearly spending columns (2024 Spend, 2023 Spend, etc.)
          for (const key of Object.keys(row)) {
            const yearMatch = key.match(/^(\d{4})\s+Spend$/);
            if (yearMatch) {
              const year = yearMatch[1];
              const value = row[key];
              if (value) {
                const spend = parseFloat(value.replace(/[£,]/g, ''));
                if (!isNaN(spend)) {
                  yearlySpending[year] = Math.round(spend * 100);
                }
              }
            }
          }

          // Parse products arrays
          const productsTreatedArray = productsTreated 
            ? productsTreated.split(',').map((p: string) => p.trim()).filter(Boolean)
            : [];
          const productsAntiSlippedArray = productsAntiSlipped
            ? productsAntiSlipped.split(',').map((p: string) => p.trim()).filter(Boolean)
            : [];

          // Update company
          await db
            .update(companies)
            .set({
              currentYearSpend: currentYearSpendPence,
              yearlySpending: Object.keys(yearlySpending).length > 0 ? yearlySpending : null,
              productsTreated: productsTreatedArray.length > 0 ? productsTreatedArray : null,
              productsAntiSlipped: productsAntiSlippedArray.length > 0 ? productsAntiSlippedArray : null,
              updatedAt: new Date(),
            })
            .where(sql`${companies.id} = ${company.id}`);

          successCount++;
        } catch (error: any) {
          errors.push(`Row ${rowNum}: ${error.message}`);
        }
      }

      res.json({
        success: successCount,
        errors,
      });
    } catch (error: any) {
      console.error("Error importing spending data:", error);
      res.status(500).json({ 
        message: "Failed to import spending data",
        error: error.message 
      });
    }
  });

  // Admin: Get unlinked activities with suggested matches
  app.get('/api/admin/unlinked-activities', isAdmin, async (req, res) => {
    try {
      // Get all activities missing company or contact links
      const unlinkedActivities = await db.select()
        .from(activities)
        .where(sql`${activities.companyId} IS NULL OR ${activities.contactId} IS NULL`)
        .orderBy(activities.activityDate);

      // Get all companies, contacts, and deals for matching
      const allCompanies = await db.select().from(companies);
      const allContacts = await db.select().from(contacts);
      const allDeals = await db.select().from(deals);

      // For each unlinked activity, suggest matches
      const suggestedMatches = await Promise.all(unlinkedActivities.map(async (activity) => {
        const suggestions: any = {
          activity,
          suggestedCompany: null,
          suggestedContact: null,
          matchReason: null,
        };

        // If activity has a dealId, use that to find company/contact
        if (activity.dealId) {
          const deal = allDeals.find(d => d.id === activity.dealId);
          if (deal) {
            if (deal.companyId && !activity.companyId) {
              suggestions.suggestedCompany = allCompanies.find(c => c.id === deal.companyId);
              suggestions.matchReason = 'Matched via deal';
            }
            if (deal.contactId && !activity.contactId) {
              suggestions.suggestedContact = allContacts.find(c => c.id === deal.contactId);
              suggestions.matchReason = suggestions.matchReason 
                ? 'Matched via deal' 
                : 'Contact matched via deal';
            }
          }
        }

        return suggestions;
      }));

      res.json({
        total: unlinkedActivities.length,
        activities: suggestedMatches,
      });
    } catch (error: any) {
      console.error("Error fetching unlinked activities:", error);
      res.status(500).json({ message: "Failed to fetch unlinked activities" });
    }
  });

  // Admin: Bulk update activity linkages
  app.post('/api/admin/link-activities', isAdmin, async (req, res) => {
    try {
      const { updates, dryRun = false } = req.body;

      if (!Array.isArray(updates)) {
        return res.status(400).json({ message: "Updates must be an array" });
      }

      const results = {
        success: 0,
        failed: 0,
        errors: [] as string[],
      };

      await db.transaction(async (tx) => {
        for (const update of updates) {
          try {
            const { activityId, companyId, contactId } = update;

            if (!activityId) {
              results.errors.push("Missing activity ID");
              results.failed++;
              continue;
            }

            // Verify activity exists
            const activity = await tx.select()
              .from(activities)
              .where(sql`${activities.id} = ${activityId}`)
              .limit(1);

            if (!activity || activity.length === 0) {
              results.errors.push(`Activity ${activityId} not found`);
              results.failed++;
              continue;
            }

            // Verify company exists if provided
            if (companyId) {
              const company = await tx.select()
                .from(companies)
                .where(sql`${companies.id} = ${companyId}`)
                .limit(1);

              if (!company || company.length === 0) {
                results.errors.push(`Company ${companyId} not found for activity ${activityId}`);
                results.failed++;
                continue;
              }
            }

            // Verify contact exists if provided
            if (contactId) {
              const contact = await tx.select()
                .from(contacts)
                .where(sql`${contacts.id} = ${contactId}`)
                .limit(1);

              if (!contact || contact.length === 0) {
                results.errors.push(`Contact ${contactId} not found for activity ${activityId}`);
                results.failed++;
                continue;
              }
            }

            if (!dryRun) {
              // Update the activity
              await tx.update(activities)
                .set({
                  companyId: companyId || null,
                  contactId: contactId || null,
                  updatedAt: new Date(),
                })
                .where(sql`${activities.id} = ${activityId}`);
            }

            results.success++;
          } catch (error: any) {
            results.errors.push(`Error updating activity: ${error.message}`);
            results.failed++;
          }
        }

        // If dry run, rollback the transaction
        if (dryRun) {
          throw new Error('DRY_RUN');
        }
      }).catch((error) => {
        // If it's a dry run, that's expected
        if (error.message !== 'DRY_RUN') {
          throw error;
        }
      });

      res.json({
        ...results,
        dryRun,
      });
    } catch (error: any) {
      console.error("Error linking activities:", error);
      res.status(500).json({ message: "Failed to link activities" });
    }
  });

  // ============================================
  // QUOTING SYSTEM API ROUTES
  // ============================================

  // Product routes
  app.get('/api/products', isAuthenticated, async (req, res) => {
    try {
      const division = req.query.division as string | undefined;
      const products = await storage.getAllProducts(division);
      res.json(products);
    } catch (error) {
      console.error('Error fetching products:', error);
      res.status(500).json({ message: 'Failed to fetch products' });
    }
  });

  app.get('/api/products/:id', isAuthenticated, async (req, res) => {
    try {
      const product = await storage.getProduct(req.params.id);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }
      res.json(product);
    } catch (error) {
      console.error('Error fetching product:', error);
      res.status(500).json({ message: 'Failed to fetch product' });
    }
  });

  app.post('/api/products', isAuthenticated, async (req, res) => {
    try {
      const parsed = insertProductSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: 'Invalid product data', errors: parsed.error.errors });
      }
      const product = await storage.createProduct(parsed.data);
      res.status(201).json(product);
    } catch (error) {
      console.error('Error creating product:', error);
      res.status(500).json({ message: 'Failed to create product' });
    }
  });

  app.patch('/api/products/:id', isAuthenticated, async (req, res) => {
    try {
      const product = await storage.updateProduct(req.params.id, req.body);
      res.json(product);
    } catch (error) {
      console.error('Error updating product:', error);
      res.status(500).json({ message: 'Failed to update product' });
    }
  });

  app.delete('/api/products/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteProduct(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting product:', error);
      res.status(500).json({ message: 'Failed to delete product' });
    }
  });

  // Price List routes
  app.get('/api/price-lists', isAuthenticated, async (req, res) => {
    try {
      const division = req.query.division as string | undefined;
      const priceLists = await storage.getAllPriceLists(division);
      res.json(priceLists);
    } catch (error) {
      console.error('Error fetching price lists:', error);
      res.status(500).json({ message: 'Failed to fetch price lists' });
    }
  });

  app.get('/api/price-lists/:id', isAuthenticated, async (req, res) => {
    try {
      const result = await storage.getPriceListWithItems(req.params.id);
      if (!result) {
        return res.status(404).json({ message: 'Price list not found' });
      }
      res.json(result);
    } catch (error) {
      console.error('Error fetching price list:', error);
      res.status(500).json({ message: 'Failed to fetch price list' });
    }
  });

  app.get('/api/price-lists/default/:division', isAuthenticated, async (req, res) => {
    try {
      const priceList = await storage.getDefaultPriceList(req.params.division);
      if (!priceList) {
        return res.status(404).json({ message: 'No default price list found for this division' });
      }
      res.json(priceList);
    } catch (error) {
      console.error('Error fetching default price list:', error);
      res.status(500).json({ message: 'Failed to fetch default price list' });
    }
  });

  app.post('/api/price-lists', isAuthenticated, async (req, res) => {
    try {
      const parsed = insertPriceListSchema.safeParse({
        ...req.body,
        createdById: (req.user as any)?.id,
      });
      if (!parsed.success) {
        return res.status(400).json({ message: 'Invalid price list data', errors: parsed.error.errors });
      }
      const priceList = await storage.createPriceList(parsed.data);
      res.status(201).json(priceList);
    } catch (error) {
      console.error('Error creating price list:', error);
      res.status(500).json({ message: 'Failed to create price list' });
    }
  });

  app.patch('/api/price-lists/:id', isAuthenticated, async (req, res) => {
    try {
      const priceList = await storage.updatePriceList(req.params.id, req.body);
      res.json(priceList);
    } catch (error) {
      console.error('Error updating price list:', error);
      res.status(500).json({ message: 'Failed to update price list' });
    }
  });

  app.delete('/api/price-lists/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deletePriceList(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting price list:', error);
      res.status(500).json({ message: 'Failed to delete price list' });
    }
  });

  // Price List Item routes
  app.get('/api/price-lists/:priceListId/items', isAuthenticated, async (req, res) => {
    try {
      const items = await storage.getPriceListItems(req.params.priceListId);
      res.json(items);
    } catch (error) {
      console.error('Error fetching price list items:', error);
      res.status(500).json({ message: 'Failed to fetch price list items' });
    }
  });

  app.post('/api/price-lists/:priceListId/items', isAuthenticated, async (req, res) => {
    try {
      const parsed = insertPriceListItemSchema.safeParse({
        ...req.body,
        priceListId: req.params.priceListId,
      });
      if (!parsed.success) {
        return res.status(400).json({ message: 'Invalid price list item data', errors: parsed.error.errors });
      }
      const item = await storage.createPriceListItem(parsed.data);
      res.status(201).json(item);
    } catch (error) {
      console.error('Error creating price list item:', error);
      res.status(500).json({ message: 'Failed to create price list item' });
    }
  });

  app.patch('/api/price-list-items/:id', isAuthenticated, async (req, res) => {
    try {
      const item = await storage.updatePriceListItem(req.params.id, req.body);
      res.json(item);
    } catch (error) {
      console.error('Error updating price list item:', error);
      res.status(500).json({ message: 'Failed to update price list item' });
    }
  });

  app.delete('/api/price-list-items/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deletePriceListItem(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting price list item:', error);
      res.status(500).json({ message: 'Failed to delete price list item' });
    }
  });

  // Quote routes
  app.get('/api/quotes', isAuthenticated, async (req, res) => {
    try {
      const filters = {
        division: req.query.division as string | undefined,
        status: req.query.status as string | undefined,
        companyId: req.query.companyId as string | undefined,
      };
      const quotes = await storage.getAllQuotes(filters);
      res.json(quotes);
    } catch (error) {
      console.error('Error fetching quotes:', error);
      res.status(500).json({ message: 'Failed to fetch quotes' });
    }
  });

  app.get('/api/quotes/:id', isAuthenticated, async (req, res) => {
    try {
      const quote = await storage.getQuote(req.params.id);
      if (!quote) {
        return res.status(404).json({ message: 'Quote not found' });
      }
      res.json(quote);
    } catch (error) {
      console.error('Error fetching quote:', error);
      res.status(500).json({ message: 'Failed to fetch quote' });
    }
  });

  app.get('/api/quotes/next-number/:division', isAuthenticated, async (req, res) => {
    try {
      const quoteNumber = await storage.getNextQuoteNumber(req.params.division);
      res.json({ quoteNumber });
    } catch (error) {
      console.error('Error generating quote number:', error);
      res.status(500).json({ message: 'Failed to generate quote number' });
    }
  });

  // Get quotes for a specific deal
  app.get('/api/deals/:dealId/quotes', isAuthenticated, async (req, res) => {
    try {
      const quotes = await storage.getQuotesByDealId(req.params.dealId);
      res.json(quotes);
    } catch (error) {
      console.error('Error fetching quotes for deal:', error);
      res.status(500).json({ message: 'Failed to fetch quotes for deal' });
    }
  });

  app.post('/api/quotes', isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.id;
      
      // Generate quote number if not provided
      let quoteNumber = req.body.quoteNumber;
      if (!quoteNumber) {
        quoteNumber = await storage.getNextQuoteNumber(req.body.division);
      }

      // Parse dates from ISO strings to Date objects
      const quoteData = {
        ...req.body,
        quoteNumber,
        createdById: userId,
        validUntil: req.body.validUntil ? new Date(req.body.validUntil) : null,
      };

      const parsed = insertQuoteSchema.safeParse(quoteData);
      
      if (!parsed.success) {
        return res.status(400).json({ message: 'Invalid quote data', errors: parsed.error.errors });
      }
      
      const quote = await storage.createQuote(parsed.data);
      
      // Create history entry
      await storage.createQuoteHistory({
        quoteId: quote.id,
        action: 'created',
        newStatus: quote.status,
        performedById: userId,
      });
      
      // If quote is linked to a deal, automatically move the deal to "quoted" stage
      if (quote.dealId) {
        const deal = await storage.getDeal(quote.dealId);
        if (deal && deal.stage !== 'quoted' && deal.stage !== 'closed_won' && deal.stage !== 'closed_lost') {
          await storage.updateDeal(quote.dealId, { stage: 'quoted' });
        }
      }
      
      res.status(201).json(quote);
    } catch (error) {
      console.error('Error creating quote:', error);
      res.status(500).json({ message: 'Failed to create quote' });
    }
  });

  app.patch('/api/quotes/:id', isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.id;
      const existingQuote = await storage.getQuote(req.params.id);
      
      if (!existingQuote) {
        return res.status(404).json({ message: 'Quote not found' });
      }

      // Convert date strings to Date objects for timestamp fields
      const updateData = { ...req.body };
      if (updateData.validUntil && typeof updateData.validUntil === 'string') {
        updateData.validUntil = new Date(updateData.validUntil);
      }
      if (updateData.sentAt && typeof updateData.sentAt === 'string') {
        updateData.sentAt = new Date(updateData.sentAt);
      }
      if (updateData.acceptedAt && typeof updateData.acceptedAt === 'string') {
        updateData.acceptedAt = new Date(updateData.acceptedAt);
      }
      if (updateData.declinedAt && typeof updateData.declinedAt === 'string') {
        updateData.declinedAt = new Date(updateData.declinedAt);
      }

      const quote = await storage.updateQuote(req.params.id, updateData);
      
      // Create history entry if status changed
      if (req.body.status && req.body.status !== existingQuote.status) {
        await storage.createQuoteHistory({
          quoteId: quote.id,
          action: req.body.status === 'sent' ? 'sent' : 'updated',
          previousStatus: existingQuote.status,
          newStatus: req.body.status,
          performedById: userId,
        });
      }
      
      res.json(quote);
    } catch (error) {
      console.error('Error updating quote:', error);
      res.status(500).json({ message: 'Failed to update quote' });
    }
  });

  app.delete('/api/quotes/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteQuote(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting quote:', error);
      res.status(500).json({ message: 'Failed to delete quote' });
    }
  });

  // Quote Line Item routes
  app.get('/api/quotes/:quoteId/line-items', isAuthenticated, async (req, res) => {
    try {
      const items = await storage.getQuoteLineItems(req.params.quoteId);
      res.json(items);
    } catch (error) {
      console.error('Error fetching quote line items:', error);
      res.status(500).json({ message: 'Failed to fetch quote line items' });
    }
  });

  app.post('/api/quotes/:quoteId/line-items', isAuthenticated, async (req, res) => {
    try {
      const parsed = insertQuoteLineItemSchema.safeParse({
        ...req.body,
        quoteId: req.params.quoteId,
      });
      
      if (!parsed.success) {
        return res.status(400).json({ message: 'Invalid line item data', errors: parsed.error.errors });
      }
      
      const item = await storage.createQuoteLineItem(parsed.data);
      
      // Recalculate quote totals
      await recalculateQuoteTotals(req.params.quoteId);
      
      res.status(201).json(item);
    } catch (error) {
      console.error('Error creating quote line item:', error);
      res.status(500).json({ message: 'Failed to create quote line item' });
    }
  });

  app.patch('/api/quote-line-items/:id', isAuthenticated, async (req, res) => {
    try {
      const item = await storage.updateQuoteLineItem(req.params.id, req.body);
      
      // Recalculate quote totals
      await recalculateQuoteTotals(item.quoteId);
      
      res.json(item);
    } catch (error) {
      console.error('Error updating quote line item:', error);
      res.status(500).json({ message: 'Failed to update quote line item' });
    }
  });

  app.delete('/api/quote-line-items/:id', isAuthenticated, async (req, res) => {
    try {
      // Get the quote ID before deleting
      const items = await db.select().from(require('@shared/schema').quoteLineItems)
        .where(sql`id = ${req.params.id}`);
      const quoteId = items[0]?.quoteId;
      
      await storage.deleteQuoteLineItem(req.params.id);
      
      // Recalculate quote totals
      if (quoteId) {
        await recalculateQuoteTotals(quoteId);
      }
      
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting quote line item:', error);
      res.status(500).json({ message: 'Failed to delete quote line item' });
    }
  });

  // Quote History route
  app.get('/api/quotes/:quoteId/history', isAuthenticated, async (req, res) => {
    try {
      const history = await storage.getQuoteHistory(req.params.quoteId);
      res.json(history);
    } catch (error) {
      console.error('Error fetching quote history:', error);
      res.status(500).json({ message: 'Failed to fetch quote history' });
    }
  });

  // Quote PDF Generation
  app.get('/api/quotes/:id/pdf', isAuthenticated, async (req, res) => {
    try {
      const quote = await storage.getQuote(req.params.id);
      
      if (!quote) {
        return res.status(404).json({ message: 'Quote not found' });
      }

      const lineItems = await storage.getQuoteLineItems(req.params.id);
      
      const formatCurrency = (pence: number) => {
        return `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      };

      const doc = new PDFDocument({ 
        margin: 50,
        size: 'A4'
      });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="Quote-${quote.quoteNumber}.pdf"`);
      
      doc.pipe(res);

      // Header
      doc.fontSize(24).font('Helvetica-Bold').text('WJ Group', 50, 50);
      doc.fontSize(10).font('Helvetica').text(quote.division, 50, 78);
      
      // Quote details on right
      doc.fontSize(20).font('Helvetica-Bold').text('QUOTE', 400, 50, { align: 'right' });
      doc.fontSize(10).font('Helvetica')
        .text(`Quote #: ${quote.quoteNumber}`, 400, 78, { align: 'right' })
        .text(`Date: ${new Date(quote.createdAt as any).toLocaleDateString('en-GB')}`, 400, 93, { align: 'right' });
      
      if (quote.validUntil) {
        doc.text(`Valid Until: ${new Date(quote.validUntil as any).toLocaleDateString('en-GB')}`, 400, 108, { align: 'right' });
      }

      // Customer details
      doc.moveTo(50, 130).lineTo(545, 130).stroke('#e5e5e5');
      
      let customerY = 145;
      doc.fontSize(12).font('Helvetica-Bold').text('Quote For:', 50, customerY);
      customerY += 18;
      
      if (quote.company) {
        doc.fontSize(11).font('Helvetica').text(quote.company.name, 50, customerY);
        customerY += 15;
        if (quote.company.address) {
          doc.fontSize(10).text(quote.company.address, 50, customerY);
          customerY += 15;
        }
      } else if (quote.customerName) {
        doc.fontSize(11).font('Helvetica').text(quote.customerName, 50, customerY);
        customerY += 15;
        if (quote.customerAddress) {
          doc.fontSize(10).text(quote.customerAddress, 50, customerY);
          customerY += 15;
        }
      }
      
      if (quote.contact) {
        doc.fontSize(10).text(`Contact: ${quote.contact.firstName || ''} ${quote.contact.lastName || ''}`.trim(), 50, customerY);
        customerY += 12;
        if (quote.contact.email) {
          doc.text(`Email: ${quote.contact.email}`, 50, customerY);
        }
      }

      // Quote title
      if (quote.title) {
        doc.moveTo(50, customerY + 20).lineTo(545, customerY + 20).stroke('#e5e5e5');
        doc.fontSize(14).font('Helvetica-Bold').text(quote.title, 50, customerY + 35);
        customerY += 55;
      } else {
        customerY += 30;
      }

      // Introduction
      if (quote.introduction) {
        doc.fontSize(10).font('Helvetica').text(quote.introduction, 50, customerY, { width: 495 });
        customerY += doc.heightOfString(quote.introduction, { width: 495 }) + 15;
      }

      // Line items table
      const tableTop = customerY + 10;
      const tableHeaders = [
        { label: 'Description', x: 50, width: 220 },
        { label: 'Qty', x: 270, width: 50 },
        { label: 'Unit', x: 320, width: 60 },
        { label: 'Unit Price', x: 380, width: 80 },
        { label: 'Total', x: 460, width: 85 },
      ];

      // Table header
      doc.rect(50, tableTop, 495, 20).fill('#f3f4f6');
      doc.fillColor('#000000').fontSize(9).font('Helvetica-Bold');
      tableHeaders.forEach(h => {
        doc.text(h.label, h.x + 5, tableTop + 6, { width: h.width - 10, align: h.label === 'Total' || h.label === 'Unit Price' ? 'right' : 'left' });
      });

      // Table rows
      let rowY = tableTop + 25;
      doc.font('Helvetica').fontSize(9);
      
      lineItems.forEach((item, index) => {
        if (rowY > 700) {
          doc.addPage();
          rowY = 50;
        }
        
        const rowHeight = Math.max(20, doc.heightOfString(item.description, { width: 210 }) + 8);
        
        if (index % 2 === 1) {
          doc.rect(50, rowY - 3, 495, rowHeight).fill('#fafafa');
          doc.fillColor('#000000');
        }
        
        doc.text(item.description, 55, rowY, { width: 210 });
        doc.text(item.quantity.toString(), 275, rowY, { width: 40 });
        doc.text(item.unitOfMeasure, 325, rowY, { width: 50 });
        doc.text(formatCurrency(item.unitPrice), 385, rowY, { width: 70, align: 'right' });
        doc.text(formatCurrency(item.lineTotal), 465, rowY, { width: 75, align: 'right' });
        
        rowY += rowHeight;
      });

      // Totals
      rowY += 10;
      doc.moveTo(350, rowY).lineTo(545, rowY).stroke('#e5e5e5');
      rowY += 10;
      
      const subtotal = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
      doc.font('Helvetica').fontSize(10)
        .text('Subtotal:', 350, rowY, { width: 100 })
        .text(formatCurrency(subtotal), 460, rowY, { width: 85, align: 'right' });
      
      rowY += 18;
      
      if (quote.discountPercent && quote.discountPercent > 0) {
        const discountAmount = Math.round(subtotal * (quote.discountPercent / 100));
        doc.text(`Discount (${quote.discountPercent}%):`, 350, rowY, { width: 100 })
          .text(`-${formatCurrency(discountAmount)}`, 460, rowY, { width: 85, align: 'right' });
        rowY += 18;
      }
      
      const vatRate = quote.vatRate || 20;
      const afterDiscount = subtotal - (quote.discountAmount || 0);
      const vatAmount = Math.round(afterDiscount * (vatRate / 100));
      doc.text(`VAT (${vatRate}%):`, 350, rowY, { width: 100 })
        .text(formatCurrency(vatAmount), 460, rowY, { width: 85, align: 'right' });
      
      rowY += 18;
      doc.moveTo(350, rowY).lineTo(545, rowY).stroke('#e5e5e5');
      rowY += 8;
      
      doc.font('Helvetica-Bold').fontSize(12)
        .text('Total:', 350, rowY, { width: 100 })
        .text(formatCurrency(quote.total), 460, rowY, { width: 85, align: 'right' });

      // Terms and conditions
      if (quote.terms) {
        rowY += 40;
        if (rowY > 650) {
          doc.addPage();
          rowY = 50;
        }
        doc.font('Helvetica-Bold').fontSize(11).text('Terms & Conditions', 50, rowY);
        rowY += 18;
        doc.font('Helvetica').fontSize(9).text(quote.terms, 50, rowY, { width: 495 });
      }

      // Footer
      doc.fontSize(8).font('Helvetica')
        .text(`Generated on ${new Date().toLocaleDateString('en-GB')} at ${new Date().toLocaleTimeString('en-GB')}`, 50, 780, { align: 'center' });

      doc.end();
    } catch (error) {
      console.error('Error generating quote PDF:', error);
      res.status(500).json({ message: 'Failed to generate PDF' });
    }
  });

  // ============================================
  // WJ Components - Lookup Endpoints (Read-only)
  // ============================================

  // GET /api/components/timber-products - list all active timber products
  app.get('/api/components/timber-products', isAuthenticated, async (req, res) => {
    try {
      const products = await storage.getActiveTimberProducts();
      res.json(products);
    } catch (error) {
      console.error('Error fetching timber products:', error);
      res.status(500).json({ message: 'Failed to fetch timber products' });
    }
  });

  // GET /api/components/nail-plates - list all active nail plates
  app.get('/api/components/nail-plates', isAuthenticated, async (req, res) => {
    try {
      const plates = await storage.getActiveNailPlates();
      res.json(plates);
    } catch (error) {
      console.error('Error fetching nail plates:', error);
      res.status(500).json({ message: 'Failed to fetch nail plates' });
    }
  });

  // GET /api/components/machines - list all active machines
  app.get('/api/components/machines', isAuthenticated, async (req, res) => {
    try {
      const machines = await storage.getActiveMachines();
      res.json(machines);
    } catch (error) {
      console.error('Error fetching machines:', error);
      res.status(500).json({ message: 'Failed to fetch machines' });
    }
  });

  // GET /api/components/timber-lengths - list all timber lengths
  app.get('/api/components/timber-lengths', isAuthenticated, async (req, res) => {
    try {
      const lengths = await storage.getTimberLengths();
      res.json(lengths);
    } catch (error) {
      console.error('Error fetching timber lengths:', error);
      res.status(500).json({ message: 'Failed to fetch timber lengths' });
    }
  });

  // ============================================
  // WJ Components - Truss Costings CRUD
  // ============================================

  // GET /api/components/costings - list all costings with pagination
  app.get('/api/components/costings', isAuthenticated, async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
      const offset = parseInt(req.query.offset as string) || 0;
      
      const result = await storage.getAllTrussCostings({ limit, offset });
      res.json({
        costings: result.costings,
        total: result.total,
        limit,
        offset,
      });
    } catch (error) {
      console.error('Error fetching truss costings:', error);
      res.status(500).json({ message: 'Failed to fetch truss costings' });
    }
  });

  // GET /api/components/costings/:id - get single costing with all related data
  app.get('/api/components/costings/:id', isAuthenticated, async (req, res) => {
    try {
      const costing = await storage.getTrussCosting(req.params.id);
      if (!costing) {
        return res.status(404).json({ message: 'Truss costing not found' });
      }
      res.json(costing);
    } catch (error) {
      console.error('Error fetching truss costing:', error);
      res.status(500).json({ message: 'Failed to fetch truss costing' });
    }
  });

  // POST /api/components/costings/calculate - calculate costing without saving
  // Uses the canonical 5-layer cost model from CostingEngine
  app.post('/api/components/costings/calculate', isAuthenticated, async (req, res) => {
    try {
      const input = req.body as TrussCostingInput;
      
      // Fetch reference data needed for calculations
      const [timberProducts, nailPlatesData, machines, timberLengths] = await Promise.all([
        storage.getActiveTimberProducts(),
        storage.getActiveNailPlates(),
        storage.getActiveMachines(),
        storage.getTimberLengths(),
      ]);
      
      const referenceData: CostingReferenceData = {
        timberProducts: timberProducts.map(p => ({
          id: p.id,
          name: p.description || '',
          actualWidth: p.actualWidth || 0,
          actualHeight: p.actualHeight || 0,
          costPricePence: p.costPricePence,
          pricePerCubicMetrePence: p.pricePerCubicMetrePence || 0,
        })),
        nailPlates: nailPlatesData.map(p => ({
          id: p.id,
          plateSize: p.plateSize || '',
          costPricePence: p.costPricePence,
        })),
        machines: machines.map(m => ({
          id: m.id,
          name: m.name,
          operationTimeSeconds: m.operationTimeSeconds,
        })),
        timberLengths: timberLengths.map(l => ({
          id: l.id,
          lengthMm: l.lengthMm,
        })),
      };
      
      // Run calculation through the costing engine
      const result = calculateTrussCosting(input, referenceData);
      
      res.json(result);
    } catch (error) {
      console.error('Error calculating truss costing:', error);
      res.status(500).json({ message: 'Failed to calculate truss costing' });
    }
  });

  // POST /api/components/costings - create new costing with nested items
  app.post('/api/components/costings', isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.id;
      const { timberItems, nailPlates, machineOps, ...costingData } = req.body;

      // Generate costing number
      const costingNumber = await storage.getNextTrussCostingNumber();

      // Calculate totals from nested items
      let materialCost = 0;
      let machineShopCost = 0;
      let pressingCost = 0;

      // Calculate timber costs
      if (timberItems && Array.isArray(timberItems)) {
        for (const item of timberItems) {
          materialCost += item.lineCost || 0;
        }
      }

      // Calculate nail plate costs (pressing)
      if (nailPlates && Array.isArray(nailPlates)) {
        for (const plate of nailPlates) {
          pressingCost += plate.lineCost || 0;
        }
      }

      // Calculate machine shop costs
      if (machineOps && Array.isArray(machineOps)) {
        for (const op of machineOps) {
          machineShopCost += op.lineCost || 0;
        }
      }

      const totalCost = materialCost + machineShopCost + pressingCost;

      // Validate and create the costing
      const parsed = insertTrussCostingSchema.safeParse({
        ...costingData,
        costingNumber,
        createdById: userId,
        materialCostPence: materialCost,
        machineShopCostPence: machineShopCost,
        pressingCostPence: pressingCost,
        totalCostPence: totalCost,
      });

      if (!parsed.success) {
        return res.status(400).json({ 
          message: 'Invalid costing data', 
          errors: parsed.error.errors 
        });
      }

      const costing = await storage.createTrussCosting(parsed.data);

      // Create nested timber items
      if (timberItems && Array.isArray(timberItems)) {
        for (let i = 0; i < timberItems.length; i++) {
          const itemParsed = insertTrussCostingTimberItemSchema.safeParse({
            ...timberItems[i],
            trussCostingId: costing.id,
            sortOrder: i,
          });
          if (itemParsed.success) {
            await storage.createTrussCostingTimberItem(itemParsed.data);
          }
        }
      }

      // Create nested nail plates
      if (nailPlates && Array.isArray(nailPlates)) {
        for (let i = 0; i < nailPlates.length; i++) {
          const plateParsed = insertTrussCostingNailPlateSchema.safeParse({
            ...nailPlates[i],
            trussCostingId: costing.id,
            sortOrder: i,
          });
          if (plateParsed.success) {
            await storage.createTrussCostingNailPlate(plateParsed.data);
          }
        }
      }

      // Create nested machine operations
      if (machineOps && Array.isArray(machineOps)) {
        for (let i = 0; i < machineOps.length; i++) {
          const opParsed = insertTrussCostingMachineOpSchema.safeParse({
            ...machineOps[i],
            trussCostingId: costing.id,
            sortOrder: i,
          });
          if (opParsed.success) {
            await storage.createTrussCostingMachineOp(opParsed.data);
          }
        }
      }

      // Return the full costing with relations
      const fullCosting = await storage.getTrussCosting(costing.id);
      res.status(201).json(fullCosting);
    } catch (error) {
      console.error('Error creating truss costing:', error);
      res.status(500).json({ message: 'Failed to create truss costing' });
    }
  });

  // PATCH /api/components/costings/:id - update existing costing
  app.patch('/api/components/costings/:id', isAuthenticated, async (req, res) => {
    try {
      const existingCosting = await storage.getTrussCosting(req.params.id);
      if (!existingCosting) {
        return res.status(404).json({ message: 'Truss costing not found' });
      }

      const { timberItems, nailPlates, machineOps, ...costingData } = req.body;

      // Calculate totals if nested items are provided
      let materialCost = existingCosting.materialCostPence || 0;
      let machineShopCost = existingCosting.machineShopCostPence || 0;
      let pressingCost = existingCosting.pressingCostPence || 0;

      // If new timber items are provided, replace and recalculate
      if (timberItems && Array.isArray(timberItems)) {
        await storage.deleteTrussCostingTimberItems(req.params.id);
        materialCost = 0;
        for (let i = 0; i < timberItems.length; i++) {
          materialCost += timberItems[i].lineCost || 0;
          const itemParsed = insertTrussCostingTimberItemSchema.safeParse({
            ...timberItems[i],
            trussCostingId: req.params.id,
            sortOrder: i,
          });
          if (itemParsed.success) {
            await storage.createTrussCostingTimberItem(itemParsed.data);
          }
        }
      }

      // If new nail plates are provided, replace and recalculate
      if (nailPlates && Array.isArray(nailPlates)) {
        await storage.deleteTrussCostingNailPlates(req.params.id);
        pressingCost = 0;
        for (let i = 0; i < nailPlates.length; i++) {
          pressingCost += nailPlates[i].lineCost || 0;
          const plateParsed = insertTrussCostingNailPlateSchema.safeParse({
            ...nailPlates[i],
            trussCostingId: req.params.id,
            sortOrder: i,
          });
          if (plateParsed.success) {
            await storage.createTrussCostingNailPlate(plateParsed.data);
          }
        }
      }

      // If new machine ops are provided, replace and recalculate
      if (machineOps && Array.isArray(machineOps)) {
        await storage.deleteTrussCostingMachineOps(req.params.id);
        machineShopCost = 0;
        for (let i = 0; i < machineOps.length; i++) {
          machineShopCost += machineOps[i].lineCost || 0;
          const opParsed = insertTrussCostingMachineOpSchema.safeParse({
            ...machineOps[i],
            trussCostingId: req.params.id,
            sortOrder: i,
          });
          if (opParsed.success) {
            await storage.createTrussCostingMachineOp(opParsed.data);
          }
        }
      }

      const totalCost = materialCost + machineShopCost + pressingCost;

      // Update the main costing record
      const updateData = {
        ...costingData,
        materialCostPence: materialCost,
        machineShopCostPence: machineShopCost,
        pressingCostPence: pressingCost,
        totalCostPence: totalCost,
      };

      await storage.updateTrussCosting(req.params.id, updateData);

      // Return the full updated costing with relations
      const fullCosting = await storage.getTrussCosting(req.params.id);
      res.json(fullCosting);
    } catch (error) {
      console.error('Error updating truss costing:', error);
      res.status(500).json({ message: 'Failed to update truss costing' });
    }
  });

  // DELETE /api/components/costings/:id - delete costing
  app.delete('/api/components/costings/:id', isAuthenticated, async (req, res) => {
    try {
      const existingCosting = await storage.getTrussCosting(req.params.id);
      if (!existingCosting) {
        return res.status(404).json({ message: 'Truss costing not found' });
      }

      // Delete related items first (cascade manually to be safe)
      await storage.deleteTrussCostingTimberItems(req.params.id);
      await storage.deleteTrussCostingNailPlates(req.params.id);
      await storage.deleteTrussCostingMachineOps(req.params.id);
      
      // Delete the main costing
      await storage.deleteTrussCosting(req.params.id);
      
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting truss costing:', error);
      res.status(500).json({ message: 'Failed to delete truss costing' });
    }
  });

  // GET /api/components/costings/:id/drawings - list all drawings for a costing
  app.get('/api/components/costings/:id/drawings', isAuthenticated, async (req, res) => {
    try {
      const drawings = await storage.getTrussCostingDrawings(req.params.id);
      res.json(drawings);
    } catch (error) {
      console.error("Error fetching drawings:", error);
      res.status(500).json({ message: "Failed to fetch drawings" });
    }
  });

  // POST /api/components/costings/:id/drawings/upload - upload a drawing
  app.post('/api/components/costings/:id/drawings/upload', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      const costing = await storage.getTrussCosting(req.params.id);
      if (!costing) {
        return res.status(404).json({ message: "Truss costing not found" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // Validate file size (max 10MB)
      const maxSize = 10 * 1024 * 1024;
      if (req.file.size > maxSize) {
        return res.status(400).json({ message: "File size must be less than 10MB" });
      }

      // Validate file type - PDF, DWG, DXF, and image files
      const allowedTypes = [
        'application/pdf',
        'application/acad',
        'application/x-dwg',
        'application/x-autocad',
        'image/x-dwg',
        'image/vnd.dwg',
        'application/dxf',
        'application/x-dxf',
        'image/vnd.dxf',
        'image/png',
        'image/jpeg',
        'image/jpg',
      ];

      // Also check by file extension for CAD files (MIME type detection can be unreliable)
      const fileName = req.file.originalname.toLowerCase();
      const hasAllowedExtension = 
        fileName.endsWith('.pdf') ||
        fileName.endsWith('.dwg') ||
        fileName.endsWith('.dxf') ||
        fileName.endsWith('.png') ||
        fileName.endsWith('.jpg') ||
        fileName.endsWith('.jpeg');

      if (!allowedTypes.includes(req.file.mimetype) && !hasAllowedExtension) {
        return res.status(400).json({ 
          message: "File type not supported. Please upload PDF, DWG, DXF, PNG, JPG, or JPEG files" 
        });
      }

      // Upload to object storage
      const { Client } = await import('@replit/object-storage');
      const client = new Client({
        bucketId: process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID
      });
      
      const storedFileName = `${Date.now()}-${req.file.originalname}`;
      const filePath = `.private/truss-drawings/${req.params.id}/${storedFileName}`;
      
      const { ok, error } = await client.uploadFromBytes(filePath, req.file.buffer);
      
      if (!ok) {
        console.error("Error uploading to storage:", error);
        return res.status(500).json({ message: "Failed to upload file to storage" });
      }

      // Create drawing record
      const drawing = await storage.createTrussCostingDrawing({
        trussCostingId: req.params.id,
        fileName: req.file.originalname,
        fileUrl: filePath,
        fileSize: req.file.size,
        fileType: req.file.mimetype,
        uploadedById: req.user.id,
      });

      res.json(drawing);
    } catch (error) {
      console.error("Error uploading drawing:", error);
      res.status(500).json({ message: "Failed to upload drawing" });
    }
  });

  // GET /api/components/costings/:id/drawings/:drawingId/download - download a drawing
  app.get('/api/components/costings/:id/drawings/:drawingId/download', isAuthenticated, async (req, res) => {
    try {
      const drawing = await storage.getTrussCostingDrawing(req.params.drawingId);
      if (!drawing) {
        return res.status(404).json({ message: "Drawing not found" });
      }

      const { Client } = await import('@replit/object-storage');
      const client = new Client({
        bucketId: process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID
      });

      const { ok, value, error } = await client.downloadAsBytes(drawing.fileUrl);
      
      if (!ok || !value) {
        console.error("Error downloading file:", error);
        return res.status(500).json({ message: "Failed to download file" });
      }

      const contentType = drawing.fileType || 'application/octet-stream';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${drawing.fileName}"`);
      res.send(value);
    } catch (error) {
      console.error("Error downloading drawing:", error);
      res.status(500).json({ message: "Failed to download drawing" });
    }
  });

  // DELETE /api/components/costings/:id/drawings/:drawingId - delete a drawing
  app.delete('/api/components/costings/:id/drawings/:drawingId', isAuthenticated, async (req, res) => {
    try {
      const drawing = await storage.getTrussCostingDrawing(req.params.drawingId);
      if (!drawing) {
        return res.status(404).json({ message: "Drawing not found" });
      }

      // Delete file from object storage
      try {
        const { Client } = await import('@replit/object-storage');
        const client = new Client({
          bucketId: process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID
        });
        await client.delete(drawing.fileUrl);
      } catch (error) {
        console.error("Error deleting file from storage:", error);
      }

      // Delete drawing record
      await storage.deleteTrussCostingDrawing(req.params.drawingId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting drawing:", error);
      res.status(500).json({ message: "Failed to delete drawing" });
    }
  });

  // POST /api/components/drawings/extract - extract timber components from an uploaded drawing
  app.post('/api/components/drawings/extract', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const allowedTypes = [
        'application/pdf',
        'application/dxf',
        'application/x-dxf',
        'image/vnd.dxf',
        'image/x-dxf',
        'application/acad',
        'application/x-acad',
        'application/autocad_dwg',
        'image/vnd.dwg',
        'image/x-dwg',
      ];
      
      const ext = req.file.originalname.toLowerCase().split('.').pop();
      const allowedExtensions = ['pdf', 'dxf', 'dwg'];
      
      if (!allowedExtensions.includes(ext) && !allowedTypes.includes(req.file.mimetype)) {
        return res.status(400).json({ 
          message: "Invalid file type. Please upload a PDF, DXF, or DWG file." 
        });
      }

      // Get timber products for matching
      const timberProducts = await storage.getActiveTimberProducts();
      
      // Import and use the extraction module
      const { extractTimberFromDrawing } = await import('./lib/drawing-extraction');
      
      const result = await extractTimberFromDrawing(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype || '',
        timberProducts
      );
      
      res.json(result);
    } catch (error) {
      console.error("Error extracting timber from drawing:", error);
      res.status(500).json({ 
        success: false,
        method: 'error',
        components: [],
        error: "Failed to extract timber components from drawing" 
      });
    }
  });

  // POST /api/components/costings/:id/drawings/:drawingId/extract - extract timber from an existing drawing
  app.post('/api/components/costings/:id/drawings/:drawingId/extract', isAuthenticated, async (req, res) => {
    try {
      const drawing = await storage.getTrussCostingDrawing(req.params.drawingId);
      if (!drawing) {
        return res.status(404).json({ message: "Drawing not found" });
      }

      const { Client } = await import('@replit/object-storage');
      const client = new Client({
        bucketId: process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID
      });

      const { ok, value, error } = await client.downloadAsBytes(drawing.fileUrl);
      
      if (!ok || !value) {
        console.error("Error downloading file:", error);
        return res.status(500).json({ message: "Failed to download drawing file" });
      }

      // Get timber products for matching
      const timberProducts = await storage.getActiveTimberProducts();
      
      // Import and use the extraction module
      const { extractTimberFromDrawing } = await import('./lib/drawing-extraction');
      
      const fileBuffer = Buffer.isBuffer(value) ? value : Buffer.from(value as unknown as ArrayBuffer);
      const result = await extractTimberFromDrawing(
        fileBuffer,
        drawing.fileName,
        drawing.fileType || '',
        timberProducts
      );
      
      res.json(result);
    } catch (error) {
      console.error("Error extracting timber from drawing:", error);
      res.status(500).json({ 
        success: false,
        method: 'error',
        components: [],
        error: "Failed to extract timber components from drawing" 
      });
    }
  });

  // ============================================
  // WJ Components - I-Beam Catalog Data
  // ============================================

  // GET /api/components/ibeam/rails - list all active I-beam rails
  app.get('/api/components/ibeam/rails', isAuthenticated, async (req, res) => {
    try {
      const rails = await storage.getActiveIBeamRails();
      res.json(rails);
    } catch (error) {
      console.error('Error fetching I-beam rails:', error);
      res.status(500).json({ message: 'Failed to fetch I-beam rails' });
    }
  });

  // GET /api/components/ibeam/osb-boards - list all active OSB boards
  app.get('/api/components/ibeam/osb-boards', isAuthenticated, async (req, res) => {
    try {
      const boards = await storage.getActiveOsbBoards();
      res.json(boards);
    } catch (error) {
      console.error('Error fetching OSB boards:', error);
      res.status(500).json({ message: 'Failed to fetch OSB boards' });
    }
  });

  // GET /api/components/ibeam/resin-products - list all active resin products
  app.get('/api/components/ibeam/resin-products', isAuthenticated, async (req, res) => {
    try {
      const products = await storage.getActiveResinProducts();
      res.json(products);
    } catch (error) {
      console.error('Error fetching resin products:', error);
      res.status(500).json({ message: 'Failed to fetch resin products' });
    }
  });

  // GET /api/components/ibeam/labour-rates - list all active labour rates
  app.get('/api/components/ibeam/labour-rates', isAuthenticated, async (req, res) => {
    try {
      const rates = await storage.getActiveIBeamLabourRates();
      res.json(rates);
    } catch (error) {
      console.error('Error fetching labour rates:', error);
      res.status(500).json({ message: 'Failed to fetch labour rates' });
    }
  });

  // ============================================
  // WJ Components - I-Beam Costings CRUD
  // ============================================

  // GET /api/components/ibeam/costings - list all I-beam costings with pagination
  app.get('/api/components/ibeam/costings', isAuthenticated, async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
      const offset = parseInt(req.query.offset as string) || 0;
      
      const result = await storage.getAllIBeamCostings({ limit, offset });
      res.json({
        costings: result.costings,
        total: result.total,
        limit,
        offset,
      });
    } catch (error) {
      console.error('Error fetching I-beam costings:', error);
      res.status(500).json({ message: 'Failed to fetch I-beam costings' });
    }
  });

  // GET /api/components/ibeam/costings/:id - get a single I-beam costing with all related data
  app.get('/api/components/ibeam/costings/:id', isAuthenticated, async (req, res) => {
    try {
      const costing = await storage.getIBeamCosting(req.params.id);
      if (!costing) {
        return res.status(404).json({ message: 'I-beam costing not found' });
      }
      res.json(costing);
    } catch (error) {
      console.error('Error fetching I-beam costing:', error);
      res.status(500).json({ message: 'Failed to fetch I-beam costing' });
    }
  });

  // POST /api/components/ibeam/costings - create a new I-beam costing
  app.post('/api/components/ibeam/costings', isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.id;
      const { railItems, osbItems, labourItems, resinItems, ...costingData } = req.body;

      // Generate costing number
      const costingNumber = await storage.getNextIBeamCostingNumber();

      // Calculate totals from nested items
      let totalMaterialCost = 0;
      let totalLabourCost = 0;

      // Calculate rail costs
      if (railItems && Array.isArray(railItems)) {
        for (const item of railItems) {
          totalMaterialCost += item.costPence || 0;
        }
      }

      // Calculate OSB costs
      if (osbItems && Array.isArray(osbItems)) {
        for (const item of osbItems) {
          totalMaterialCost += item.costPence || 0;
        }
      }

      // Calculate resin costs
      if (resinItems && Array.isArray(resinItems)) {
        for (const item of resinItems) {
          totalMaterialCost += item.totalCostPence || 0;
        }
      }

      // Calculate labour costs
      if (labourItems && Array.isArray(labourItems)) {
        for (const item of labourItems) {
          totalLabourCost += item.costPence || 0;
        }
      }

      const totalCost = totalMaterialCost + totalLabourCost;
      const margin = parseFloat(costingData.targetGrossMargin) || 40;
      const sellingPrice = Math.round(totalCost / (1 - margin / 100));

      // Validate and create the costing
      const parsed = insertIBeamCostingSchema.safeParse({
        ...costingData,
        costingNumber,
        createdById: userId,
        totalMaterialCostPence: totalMaterialCost,
        totalLabourCostPence: totalLabourCost,
        totalCostPence: totalCost,
        sellingPricePence: sellingPrice,
      });

      if (!parsed.success) {
        return res.status(400).json({ 
          message: 'Invalid costing data', 
          errors: parsed.error.errors 
        });
      }

      const costing = await storage.createIBeamCosting(parsed.data);

      // Create nested rail items
      if (railItems && Array.isArray(railItems)) {
        for (let i = 0; i < railItems.length; i++) {
          const itemParsed = insertIBeamCostingRailItemSchema.safeParse({
            ...railItems[i],
            ibeamCostingId: costing.id,
            sortOrder: i,
          });
          if (itemParsed.success) {
            await storage.createIBeamCostingRailItem(itemParsed.data);
          }
        }
      }

      // Create nested OSB items
      if (osbItems && Array.isArray(osbItems)) {
        for (let i = 0; i < osbItems.length; i++) {
          const itemParsed = insertIBeamCostingOsbItemSchema.safeParse({
            ...osbItems[i],
            ibeamCostingId: costing.id,
            sortOrder: i,
          });
          if (itemParsed.success) {
            await storage.createIBeamCostingOsbItem(itemParsed.data);
          }
        }
      }

      // Create nested labour items
      if (labourItems && Array.isArray(labourItems)) {
        for (let i = 0; i < labourItems.length; i++) {
          const itemParsed = insertIBeamCostingLabourSchema.safeParse({
            ...labourItems[i],
            ibeamCostingId: costing.id,
            sortOrder: i,
          });
          if (itemParsed.success) {
            await storage.createIBeamCostingLabour(itemParsed.data);
          }
        }
      }

      // Create nested resin items
      if (resinItems && Array.isArray(resinItems)) {
        for (const item of resinItems) {
          const itemParsed = insertIBeamCostingResinSchema.safeParse({
            ...item,
            ibeamCostingId: costing.id,
          });
          if (itemParsed.success) {
            await storage.createIBeamCostingResin(itemParsed.data);
          }
        }
      }

      // Fetch complete costing with relations
      const fullCosting = await storage.getIBeamCosting(costing.id);
      res.status(201).json(fullCosting);
    } catch (error) {
      console.error('Error creating I-beam costing:', error);
      res.status(500).json({ message: 'Failed to create I-beam costing' });
    }
  });

  // PATCH /api/components/ibeam/costings/:id - update an I-beam costing
  app.patch('/api/components/ibeam/costings/:id', isAuthenticated, async (req, res) => {
    try {
      const existingCosting = await storage.getIBeamCosting(req.params.id);
      if (!existingCosting) {
        return res.status(404).json({ message: 'I-beam costing not found' });
      }

      const { railItems, osbItems, labourItems, resinItems, ...costingData } = req.body;

      // Calculate totals if nested items are provided
      let totalMaterialCost = existingCosting.totalMaterialCostPence || 0;
      let totalLabourCost = existingCosting.totalLabourCostPence || 0;

      // If new rail items are provided, replace and recalculate
      if (railItems && Array.isArray(railItems)) {
        await storage.deleteIBeamCostingRailItems(req.params.id);
        let railCost = 0;
        for (let i = 0; i < railItems.length; i++) {
          railCost += railItems[i].costPence || 0;
          const itemParsed = insertIBeamCostingRailItemSchema.safeParse({
            ...railItems[i],
            ibeamCostingId: req.params.id,
            sortOrder: i,
          });
          if (itemParsed.success) {
            await storage.createIBeamCostingRailItem(itemParsed.data);
          }
        }
        // Update material cost from rails (need to recalculate based on new data)
      }

      // If new OSB items are provided, replace and recalculate
      if (osbItems && Array.isArray(osbItems)) {
        await storage.deleteIBeamCostingOsbItems(req.params.id);
        for (let i = 0; i < osbItems.length; i++) {
          const itemParsed = insertIBeamCostingOsbItemSchema.safeParse({
            ...osbItems[i],
            ibeamCostingId: req.params.id,
            sortOrder: i,
          });
          if (itemParsed.success) {
            await storage.createIBeamCostingOsbItem(itemParsed.data);
          }
        }
      }

      // If new labour items are provided, replace and recalculate
      if (labourItems && Array.isArray(labourItems)) {
        await storage.deleteIBeamCostingLabour(req.params.id);
        totalLabourCost = 0;
        for (let i = 0; i < labourItems.length; i++) {
          totalLabourCost += labourItems[i].costPence || 0;
          const itemParsed = insertIBeamCostingLabourSchema.safeParse({
            ...labourItems[i],
            ibeamCostingId: req.params.id,
            sortOrder: i,
          });
          if (itemParsed.success) {
            await storage.createIBeamCostingLabour(itemParsed.data);
          }
        }
      }

      // If new resin items are provided, replace
      if (resinItems && Array.isArray(resinItems)) {
        await storage.deleteIBeamCostingResin(req.params.id);
        for (const item of resinItems) {
          const itemParsed = insertIBeamCostingResinSchema.safeParse({
            ...item,
            ibeamCostingId: req.params.id,
          });
          if (itemParsed.success) {
            await storage.createIBeamCostingResin(itemParsed.data);
          }
        }
      }

      // Recalculate totals by fetching all current items
      const [currentRails, currentOsb, currentLabour, currentResin] = await Promise.all([
        storage.getIBeamCostingRailItems(req.params.id),
        storage.getIBeamCostingOsbItems(req.params.id),
        storage.getIBeamCostingLabour(req.params.id),
        storage.getIBeamCostingResin(req.params.id),
      ]);

      totalMaterialCost = 
        currentRails.reduce((sum, r) => sum + (r.costPence || 0), 0) +
        currentOsb.reduce((sum, o) => sum + (o.costPence || 0), 0) +
        currentResin.reduce((sum, r) => sum + (r.totalCostPence || 0), 0);
      totalLabourCost = currentLabour.reduce((sum, l) => sum + (l.costPence || 0), 0);

      const totalCost = totalMaterialCost + totalLabourCost;
      const margin = parseFloat(costingData.targetGrossMargin || existingCosting.targetGrossMargin) || 40;
      const sellingPrice = Math.round(totalCost / (1 - margin / 100));

      const updated = await storage.updateIBeamCosting(req.params.id, {
        ...costingData,
        totalMaterialCostPence: totalMaterialCost,
        totalLabourCostPence: totalLabourCost,
        totalCostPence: totalCost,
        sellingPricePence: sellingPrice,
      });

      const fullCosting = await storage.getIBeamCosting(req.params.id);
      res.json(fullCosting);
    } catch (error) {
      console.error('Error updating I-beam costing:', error);
      res.status(500).json({ message: 'Failed to update I-beam costing' });
    }
  });

  // DELETE /api/components/ibeam/costings/:id - delete an I-beam costing
  app.delete('/api/components/ibeam/costings/:id', isAuthenticated, async (req, res) => {
    try {
      const existingCosting = await storage.getIBeamCosting(req.params.id);
      if (!existingCosting) {
        return res.status(404).json({ message: 'I-beam costing not found' });
      }

      // Delete related items first (cascade manually to be safe)
      await storage.deleteIBeamCostingRailItems(req.params.id);
      await storage.deleteIBeamCostingOsbItems(req.params.id);
      await storage.deleteIBeamCostingLabour(req.params.id);
      await storage.deleteIBeamCostingResin(req.params.id);
      
      // Delete the main costing
      await storage.deleteIBeamCosting(req.params.id);
      
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting I-beam costing:', error);
      res.status(500).json({ message: 'Failed to delete I-beam costing' });
    }
  });

  // ============================================
  // WJ Components - I-Beam Costing Drawings
  // ============================================

  // GET /api/components/ibeam/costings/:id/drawings - list drawings for a costing
  app.get('/api/components/ibeam/costings/:id/drawings', isAuthenticated, async (req, res) => {
    try {
      const drawings = await storage.getIBeamCostingDrawings(req.params.id);
      res.json(drawings);
    } catch (error) {
      console.error("Error fetching I-beam drawings:", error);
      res.status(500).json({ message: "Failed to fetch drawings" });
    }
  });

  // POST /api/components/ibeam/costings/:id/drawings/upload - upload a drawing
  app.post('/api/components/ibeam/costings/:id/drawings/upload', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      const costing = await storage.getIBeamCosting(req.params.id);
      if (!costing) {
        return res.status(404).json({ message: "I-beam costing not found" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // Validate file size (max 10MB)
      const maxSize = 10 * 1024 * 1024;
      if (req.file.size > maxSize) {
        return res.status(400).json({ message: "File size must be less than 10MB" });
      }

      // Validate file type - DXF and image files
      const fileName = req.file.originalname.toLowerCase();
      const hasAllowedExtension = 
        fileName.endsWith('.dxf') ||
        fileName.endsWith('.png') ||
        fileName.endsWith('.jpg') ||
        fileName.endsWith('.jpeg');

      if (!hasAllowedExtension) {
        return res.status(400).json({ 
          message: "File type not supported. Please upload DXF, PNG, JPG, or JPEG files" 
        });
      }

      // Upload to object storage
      const { Client } = await import('@replit/object-storage');
      const client = new Client({
        bucketId: process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID
      });
      
      const storedFileName = `${Date.now()}-${req.file.originalname}`;
      const filePath = `.private/ibeam-drawings/${req.params.id}/${storedFileName}`;
      
      const { ok, error } = await client.uploadFromBytes(filePath, req.file.buffer);
      
      if (!ok) {
        console.error("Error uploading to storage:", error);
        return res.status(500).json({ message: "Failed to upload file to storage" });
      }

      // Create drawing record
      const drawing = await storage.createIBeamCostingDrawing({
        ibeamCostingId: req.params.id,
        fileName: req.file.originalname,
        storagePath: filePath,
        fileSize: req.file.size,
        fileType: req.file.mimetype,
        uploadedById: req.user.id,
      });

      res.json(drawing);
    } catch (error) {
      console.error("Error uploading I-beam drawing:", error);
      res.status(500).json({ message: "Failed to upload drawing" });
    }
  });

  // GET /api/components/ibeam/costings/:id/drawings/:drawingId/download - download a drawing
  app.get('/api/components/ibeam/costings/:id/drawings/:drawingId/download', isAuthenticated, async (req, res) => {
    try {
      const drawing = await storage.getIBeamCostingDrawing(req.params.drawingId);
      if (!drawing) {
        return res.status(404).json({ message: "Drawing not found" });
      }

      const { Client } = await import('@replit/object-storage');
      const client = new Client({
        bucketId: process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID
      });

      const { ok, value, error } = await client.downloadAsBytes(drawing.storagePath);
      
      if (!ok || !value) {
        console.error("Error downloading file:", error);
        return res.status(500).json({ message: "Failed to download file" });
      }

      const contentType = drawing.fileType || 'application/octet-stream';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${drawing.fileName}"`);
      res.send(value);
    } catch (error) {
      console.error("Error downloading I-beam drawing:", error);
      res.status(500).json({ message: "Failed to download drawing" });
    }
  });

  // DELETE /api/components/ibeam/costings/:id/drawings/:drawingId - delete a drawing
  app.delete('/api/components/ibeam/costings/:id/drawings/:drawingId', isAuthenticated, async (req, res) => {
    try {
      const drawing = await storage.getIBeamCostingDrawing(req.params.drawingId);
      if (!drawing) {
        return res.status(404).json({ message: "Drawing not found" });
      }

      // Delete file from object storage
      try {
        const { Client } = await import('@replit/object-storage');
        const client = new Client({
          bucketId: process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID
        });
        await client.delete(drawing.storagePath);
      } catch (error) {
        console.error("Error deleting file from storage:", error);
      }

      // Delete drawing record
      await storage.deleteIBeamCostingDrawing(req.params.drawingId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting I-beam drawing:", error);
      res.status(500).json({ message: "Failed to delete drawing" });
    }
  });

  // POST /api/components/ibeam/drawings/extract - extract I-beam components from an uploaded drawing
  app.post('/api/components/ibeam/drawings/extract', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const ext = req.file.originalname.toLowerCase().split('.').pop();
      const allowedExtensions = ['dxf', 'png', 'jpg', 'jpeg'];
      
      if (!allowedExtensions.includes(ext)) {
        return res.status(400).json({ 
          message: "Invalid file type. Please upload a DXF, PNG, JPG, or JPEG file." 
        });
      }

      // Get I-beam rails for matching
      const rails = await storage.getActiveIBeamRails();
      
      // Import and use the extraction module
      const { extractIBeamFromDrawing } = await import('./lib/drawing-extraction');
      
      const result = await extractIBeamFromDrawing(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype || '',
        rails
      );
      
      res.json(result);
    } catch (error) {
      console.error("Error extracting I-beam components from drawing:", error);
      res.status(500).json({ 
        success: false,
        method: 'error',
        components: [],
        error: "Failed to extract I-beam components from drawing" 
      });
    }
  });

  // Helper function to recalculate quote totals
  async function recalculateQuoteTotals(quoteId: string) {
    const lineItems = await storage.getQuoteLineItems(quoteId);
    const quote = await storage.getQuote(quoteId);
    
    if (!quote) return;
    
    const subtotal = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const discountAmount = quote.discountPercent 
      ? Math.round(subtotal * (quote.discountPercent / 100))
      : (quote.discountAmount || 0);
    const afterDiscount = subtotal - discountAmount;
    const vatAmount = Math.round(afterDiscount * ((quote.vatRate || 20) / 100));
    const total = afterDiscount + vatAmount;
    
    await storage.updateQuote(quoteId, {
      subtotal,
      discountAmount,
      vatAmount,
      total,
    });
  }

  // ============================================
  // TRANSPORT PLANNING ROUTES
  // ============================================

  // Helper function to calculate journey time based on miles and vehicle type
  function calculateJourneyTime(miles: number, vehicleType: string): number {
    const avgSpeed = vehicleAverageSpeeds[vehicleType as VehicleType] || 45;
    const hours = miles / avgSpeed;
    const minutes = Math.round(hours * 60);
    // Add 30 minutes for loading/unloading
    return minutes + 30;
  }

  // GET /api/transport/vehicles - List all vehicles
  app.get('/api/transport/vehicles', isAuthenticated, async (req, res) => {
    try {
      const vehicles = await storage.getTransportVehicles();
      res.json(vehicles);
    } catch (error) {
      console.error("Error fetching vehicles:", error);
      res.status(500).json({ message: "Failed to fetch vehicles" });
    }
  });

  // GET /api/transport/vehicles/:id - Get a single vehicle
  app.get('/api/transport/vehicles/:id', isAuthenticated, async (req, res) => {
    try {
      const vehicle = await storage.getTransportVehicle(req.params.id);
      if (!vehicle) {
        return res.status(404).json({ message: "Vehicle not found" });
      }
      res.json(vehicle);
    } catch (error) {
      console.error("Error fetching vehicle:", error);
      res.status(500).json({ message: "Failed to fetch vehicle" });
    }
  });

  // POST /api/transport/vehicles - Create a new vehicle
  app.post('/api/transport/vehicles', isAuthenticated, async (req, res) => {
    try {
      const parsed = insertTransportVehicleSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid vehicle data", errors: parsed.error.errors });
      }
      const vehicle = await storage.createTransportVehicle(parsed.data);
      res.status(201).json(vehicle);
    } catch (error) {
      console.error("Error creating vehicle:", error);
      res.status(500).json({ message: "Failed to create vehicle" });
    }
  });

  // PATCH /api/transport/vehicles/:id - Update a vehicle
  app.patch('/api/transport/vehicles/:id', isAuthenticated, async (req, res) => {
    try {
      const vehicle = await storage.updateTransportVehicle(req.params.id, req.body);
      if (!vehicle) {
        return res.status(404).json({ message: "Vehicle not found" });
      }
      res.json(vehicle);
    } catch (error) {
      console.error("Error updating vehicle:", error);
      res.status(500).json({ message: "Failed to update vehicle" });
    }
  });

  // DELETE /api/transport/vehicles/:id - Delete a vehicle
  app.delete('/api/transport/vehicles/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteTransportVehicle(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting vehicle:", error);
      res.status(500).json({ message: "Failed to delete vehicle" });
    }
  });

  // GET /api/transport/drivers - List all drivers
  app.get('/api/transport/drivers', isAuthenticated, async (req, res) => {
    try {
      const drivers = await storage.getTransportDrivers();
      res.json(drivers);
    } catch (error) {
      console.error("Error fetching drivers:", error);
      res.status(500).json({ message: "Failed to fetch drivers" });
    }
  });

  // GET /api/transport/drivers/:id - Get a single driver
  app.get('/api/transport/drivers/:id', isAuthenticated, async (req, res) => {
    try {
      const driver = await storage.getTransportDriver(req.params.id);
      if (!driver) {
        return res.status(404).json({ message: "Driver not found" });
      }
      res.json(driver);
    } catch (error) {
      console.error("Error fetching driver:", error);
      res.status(500).json({ message: "Failed to fetch driver" });
    }
  });

  // POST /api/transport/drivers - Create a new driver
  app.post('/api/transport/drivers', isAuthenticated, async (req, res) => {
    try {
      // Preprocess date strings to Date objects
      const body = {
        ...req.body,
        licenseExpiry: req.body.licenseExpiry ? new Date(req.body.licenseExpiry) : null,
        cpcExpiry: req.body.cpcExpiry ? new Date(req.body.cpcExpiry) : null,
        tachoCardExpiry: req.body.tachoCardExpiry ? new Date(req.body.tachoCardExpiry) : null,
      };
      const parsed = insertTransportDriverSchema.safeParse(body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid driver data", errors: parsed.error.errors });
      }
      const driver = await storage.createTransportDriver(parsed.data);
      res.status(201).json(driver);
    } catch (error) {
      console.error("Error creating driver:", error);
      res.status(500).json({ message: "Failed to create driver" });
    }
  });

  // PATCH /api/transport/drivers/:id - Update a driver
  app.patch('/api/transport/drivers/:id', isAuthenticated, async (req, res) => {
    try {
      // Preprocess date strings to Date objects
      const body = { ...req.body };
      if (body.licenseExpiry !== undefined) {
        body.licenseExpiry = body.licenseExpiry ? new Date(body.licenseExpiry) : null;
      }
      if (body.cpcExpiry !== undefined) {
        body.cpcExpiry = body.cpcExpiry ? new Date(body.cpcExpiry) : null;
      }
      if (body.tachoCardExpiry !== undefined) {
        body.tachoCardExpiry = body.tachoCardExpiry ? new Date(body.tachoCardExpiry) : null;
      }
      const driver = await storage.updateTransportDriver(req.params.id, body);
      if (!driver) {
        return res.status(404).json({ message: "Driver not found" });
      }
      res.json(driver);
    } catch (error) {
      console.error("Error updating driver:", error);
      res.status(500).json({ message: "Failed to update driver" });
    }
  });

  // DELETE /api/transport/drivers/:id - Delete a driver
  app.delete('/api/transport/drivers/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteTransportDriver(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting driver:", error);
      res.status(500).json({ message: "Failed to delete driver" });
    }
  });

  // GET /api/transport/journeys - List journeys with optional filtering
  app.get('/api/transport/journeys', isAuthenticated, async (req, res) => {
    try {
      const { date, vehicleId, driverId, status } = req.query;
      const filters: any = {};
      if (date) filters.date = new Date(date as string);
      if (vehicleId) filters.vehicleId = vehicleId as string;
      if (driverId) filters.driverId = driverId as string;
      if (status) filters.status = status as string;
      
      const journeys = await storage.getTransportJourneys(filters);
      res.json(journeys);
    } catch (error) {
      console.error("Error fetching journeys:", error);
      res.status(500).json({ message: "Failed to fetch journeys" });
    }
  });

  // GET /api/transport/journeys/:id - Get a single journey
  app.get('/api/transport/journeys/:id', isAuthenticated, async (req, res) => {
    try {
      const journey = await storage.getTransportJourney(req.params.id);
      if (!journey) {
        return res.status(404).json({ message: "Journey not found" });
      }
      res.json(journey);
    } catch (error) {
      console.error("Error fetching journey:", error);
      res.status(500).json({ message: "Failed to fetch journey" });
    }
  });

  // POST /api/transport/journeys - Create a new journey
  app.post('/api/transport/journeys', isAuthenticated, async (req: any, res) => {
    try {
      // Preprocess date strings to Date objects
      const body = {
        ...req.body,
        date: req.body.date ? new Date(req.body.date) : null,
        scheduledDeparture: req.body.scheduledDeparture ? new Date(req.body.scheduledDeparture) : null,
        actualDeparture: req.body.actualDeparture ? new Date(req.body.actualDeparture) : null,
        actualArrival: req.body.actualArrival ? new Date(req.body.actualArrival) : null,
        loadDescription: req.body.loadDescription || null,
        notes: req.body.notes || null,
        vehicleId: req.body.vehicleId || null,
        driverId: req.body.driverId || null,
        companyId: req.body.companyId || null,
      };
      const parsed = insertTransportJourneySchema.safeParse(body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid journey data", errors: parsed.error.errors });
      }
      
      // Calculate estimated time if not provided
      let estimatedTimeMinutes = parsed.data.estimatedTimeMinutes;
      if (!estimatedTimeMinutes && parsed.data.miles) {
        const vehicle = parsed.data.vehicleId ? await storage.getTransportVehicle(parsed.data.vehicleId) : null;
        const vehicleType = vehicle?.vehicleType || 'flatbed_trailer';
        estimatedTimeMinutes = calculateJourneyTime(parsed.data.miles, vehicleType);
      }
      
      const journey = await storage.createTransportJourney({
        ...parsed.data,
        estimatedTimeMinutes,
        createdById: req.user?.id,
      });
      res.status(201).json(journey);
    } catch (error) {
      console.error("Error creating journey:", error);
      res.status(500).json({ message: "Failed to create journey" });
    }
  });

  // POST /api/transport/journeys/calculate-time - Calculate journey time
  app.post('/api/transport/journeys/calculate-time', isAuthenticated, async (req, res) => {
    try {
      const { miles, vehicleId, vehicleType } = req.body;
      
      if (!miles || miles <= 0) {
        return res.status(400).json({ message: "Valid miles required" });
      }
      
      let type = vehicleType;
      if (!type && vehicleId) {
        const vehicle = await storage.getTransportVehicle(vehicleId);
        type = vehicle?.vehicleType;
      }
      
      const estimatedMinutes = calculateJourneyTime(miles, type || 'flatbed_trailer');
      const hours = Math.floor(estimatedMinutes / 60);
      const minutes = estimatedMinutes % 60;
      
      res.json({
        estimatedMinutes,
        formattedTime: hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`,
        averageSpeed: vehicleAverageSpeeds[type as VehicleType] || 45,
      });
    } catch (error) {
      console.error("Error calculating journey time:", error);
      res.status(500).json({ message: "Failed to calculate journey time" });
    }
  });

  // PATCH /api/transport/journeys/:id - Update a journey
  app.patch('/api/transport/journeys/:id', isAuthenticated, async (req, res) => {
    try {
      // Preprocess date strings to Date objects
      const body = { ...req.body };
      if (body.date !== undefined) {
        body.date = body.date ? new Date(body.date) : null;
      }
      if (body.scheduledDeparture !== undefined) {
        body.scheduledDeparture = body.scheduledDeparture ? new Date(body.scheduledDeparture) : null;
      }
      if (body.actualDeparture !== undefined) {
        body.actualDeparture = body.actualDeparture ? new Date(body.actualDeparture) : null;
      }
      if (body.actualArrival !== undefined) {
        body.actualArrival = body.actualArrival ? new Date(body.actualArrival) : null;
      }
      const journey = await storage.updateTransportJourney(req.params.id, body);
      if (!journey) {
        return res.status(404).json({ message: "Journey not found" });
      }
      res.json(journey);
    } catch (error) {
      console.error("Error updating journey:", error);
      res.status(500).json({ message: "Failed to update journey" });
    }
  });

  // DELETE /api/transport/journeys/:id - Delete a journey
  app.delete('/api/transport/journeys/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteTransportJourney(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting journey:", error);
      res.status(500).json({ message: "Failed to delete journey" });
    }
  });

  // GET /api/transport/maintenance - List maintenance records
  app.get('/api/transport/maintenance', isAuthenticated, async (req, res) => {
    try {
      const { vehicleId, type, status, upcoming } = req.query;
      const filters: any = {};
      if (vehicleId) filters.vehicleId = vehicleId as string;
      if (type) filters.maintenanceType = type as string;
      if (status) filters.status = status as string;
      if (upcoming === 'true') filters.upcoming = true;
      
      const maintenance = await storage.getTransportMaintenance(filters);
      res.json(maintenance);
    } catch (error) {
      console.error("Error fetching maintenance:", error);
      res.status(500).json({ message: "Failed to fetch maintenance records" });
    }
  });

  // GET /api/transport/maintenance/:id - Get a single maintenance record
  app.get('/api/transport/maintenance/:id', isAuthenticated, async (req, res) => {
    try {
      const maintenance = await storage.getTransportMaintenanceRecord(req.params.id);
      if (!maintenance) {
        return res.status(404).json({ message: "Maintenance record not found" });
      }
      res.json(maintenance);
    } catch (error) {
      console.error("Error fetching maintenance record:", error);
      res.status(500).json({ message: "Failed to fetch maintenance record" });
    }
  });

  // POST /api/transport/maintenance - Create a new maintenance record
  app.post('/api/transport/maintenance', isAuthenticated, async (req: any, res) => {
    try {
      // Preprocess date strings to Date objects
      const body = {
        ...req.body,
        scheduledDate: req.body.scheduledDate ? new Date(req.body.scheduledDate) : null,
        completedDate: req.body.completedDate ? new Date(req.body.completedDate) : null,
        nextDueDate: req.body.nextDueDate ? new Date(req.body.nextDueDate) : null,
        description: req.body.description || null,
        notes: req.body.notes || null,
        costPence: req.body.costPence || null,
        mileageAtService: req.body.mileageAtService || null,
        performedBy: req.body.performedBy || null,
      };
      const parsed = insertTransportMaintenanceSchema.safeParse(body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid maintenance data", errors: parsed.error.errors });
      }
      const maintenance = await storage.createTransportMaintenance({
        ...parsed.data,
        createdById: req.user?.id,
      });
      res.status(201).json(maintenance);
    } catch (error) {
      console.error("Error creating maintenance record:", error);
      res.status(500).json({ message: "Failed to create maintenance record" });
    }
  });

  // PATCH /api/transport/maintenance/:id - Update a maintenance record
  app.patch('/api/transport/maintenance/:id', isAuthenticated, async (req, res) => {
    try {
      // Preprocess date strings to Date objects
      const body = { ...req.body };
      if (body.scheduledDate !== undefined) {
        body.scheduledDate = body.scheduledDate ? new Date(body.scheduledDate) : null;
      }
      if (body.completedDate !== undefined) {
        body.completedDate = body.completedDate ? new Date(body.completedDate) : null;
      }
      if (body.nextDueDate !== undefined) {
        body.nextDueDate = body.nextDueDate ? new Date(body.nextDueDate) : null;
      }
      const maintenance = await storage.updateTransportMaintenance(req.params.id, body);
      if (!maintenance) {
        return res.status(404).json({ message: "Maintenance record not found" });
      }
      res.json(maintenance);
    } catch (error) {
      console.error("Error updating maintenance record:", error);
      res.status(500).json({ message: "Failed to update maintenance record" });
    }
  });

  // DELETE /api/transport/maintenance/:id - Delete a maintenance record
  app.delete('/api/transport/maintenance/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteTransportMaintenance(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting maintenance record:", error);
      res.status(500).json({ message: "Failed to delete maintenance record" });
    }
  });

  // GET /api/transport/schedule - Get schedule for a date range
  app.get('/api/transport/schedule', isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      if (!startDate || !endDate) {
        return res.status(400).json({ message: "startDate and endDate required" });
      }
      
      const schedule = await storage.getTransportSchedule(
        new Date(startDate as string),
        new Date(endDate as string)
      );
      res.json(schedule);
    } catch (error) {
      console.error("Error fetching schedule:", error);
      res.status(500).json({ message: "Failed to fetch schedule" });
    }
  });

  // GET /api/transport/stats - Get transport dashboard stats
  app.get('/api/transport/stats', isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getTransportStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching transport stats:", error);
      res.status(500).json({ message: "Failed to fetch transport stats" });
    }
  });

  // ============================================
  // HR MODULE - TRAINING MATRIX ROUTES
  // ============================================

  // GET /api/hr/training-categories - Get all training categories with courses
  app.get('/api/hr/training-categories', isAuthenticated, async (req, res) => {
    try {
      const categories = await storage.getTrainingCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching training categories:", error);
      res.status(500).json({ message: "Failed to fetch training categories" });
    }
  });

  // POST /api/hr/training-categories - Create a training category
  app.post('/api/hr/training-categories', isAuthenticated, async (req, res) => {
    try {
      const parsed = insertTrainingCategorySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid category data", errors: parsed.error.errors });
      }
      const category = await storage.createTrainingCategory(parsed.data);
      res.status(201).json(category);
    } catch (error) {
      console.error("Error creating training category:", error);
      res.status(500).json({ message: "Failed to create training category" });
    }
  });

  // GET /api/hr/training-courses - Get all training courses
  app.get('/api/hr/training-courses', isAuthenticated, async (req, res) => {
    try {
      const { categoryId } = req.query;
      const courses = await storage.getTrainingCourses(categoryId as string | undefined);
      res.json(courses);
    } catch (error) {
      console.error("Error fetching training courses:", error);
      res.status(500).json({ message: "Failed to fetch training courses" });
    }
  });

  // POST /api/hr/training-courses - Create a training course
  app.post('/api/hr/training-courses', isAuthenticated, async (req, res) => {
    try {
      const parsed = insertTrainingCourseSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid course data", errors: parsed.error.errors });
      }
      const course = await storage.createTrainingCourse(parsed.data);
      res.status(201).json(course);
    } catch (error) {
      console.error("Error creating training course:", error);
      res.status(500).json({ message: "Failed to create training course" });
    }
  });

  // GET /api/hr/employees - Get all HR employees
  app.get('/api/hr/employees', isAuthenticated, async (req, res) => {
    try {
      const { active } = req.query;
      const employees = await storage.getHrEmployees(active === 'true' ? true : active === 'false' ? false : undefined);
      res.json(employees);
    } catch (error) {
      console.error("Error fetching HR employees:", error);
      res.status(500).json({ message: "Failed to fetch employees" });
    }
  });

  // POST /api/hr/employees - Create an HR employee
  app.post('/api/hr/employees', isAuthenticated, async (req, res) => {
    try {
      const body = { 
        ...req.body, 
        startDate: req.body.startDate ? new Date(req.body.startDate) : null 
      };
      const parsed = insertHrEmployeeSchema.safeParse(body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid employee data", errors: parsed.error.errors });
      }
      const employee = await storage.createHrEmployee(parsed.data);
      res.status(201).json(employee);
    } catch (error) {
      console.error("Error creating HR employee:", error);
      res.status(500).json({ message: "Failed to create employee" });
    }
  });

  // PATCH /api/hr/employees/:id - Update an HR employee
  app.patch('/api/hr/employees/:id', isAuthenticated, async (req, res) => {
    try {
      const body = { ...req.body };
      if (body.startDate !== undefined) {
        body.startDate = body.startDate ? new Date(body.startDate) : null;
      }
      const employee = await storage.updateHrEmployee(req.params.id, body);
      if (!employee) {
        return res.status(404).json({ message: "Employee not found" });
      }
      res.json(employee);
    } catch (error) {
      console.error("Error updating HR employee:", error);
      res.status(500).json({ message: "Failed to update employee" });
    }
  });

  // GET /api/hr/training-matrix - Get the full training matrix (employees with all training records)
  app.get('/api/hr/training-matrix', isAuthenticated, async (req, res) => {
    try {
      const matrix = await storage.getTrainingMatrix();
      res.json(matrix);
    } catch (error) {
      console.error("Error fetching training matrix:", error);
      res.status(500).json({ message: "Failed to fetch training matrix" });
    }
  });

  // GET /api/hr/training-records - Get training records with optional filters
  app.get('/api/hr/training-records', isAuthenticated, async (req, res) => {
    try {
      const { employeeId, courseId } = req.query;
      const records = await storage.getTrainingRecords({
        employeeId: employeeId as string | undefined,
        courseId: courseId as string | undefined,
      });
      res.json(records);
    } catch (error) {
      console.error("Error fetching training records:", error);
      res.status(500).json({ message: "Failed to fetch training records" });
    }
  });

  // POST /api/hr/training-records - Create or update a training record
  app.post('/api/hr/training-records', isAuthenticated, async (req: any, res) => {
    try {
      const body = {
        ...req.body,
        trainingDocDate: req.body.trainingDocDate ? new Date(req.body.trainingDocDate) : null,
        ssowDate: req.body.ssowDate ? new Date(req.body.ssowDate) : null,
        riskAssessmentDate: req.body.riskAssessmentDate ? new Date(req.body.riskAssessmentDate) : null,
        updatedById: req.user?.id,
      };
      const parsed = insertEmployeeTrainingRecordSchema.safeParse(body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid training record data", errors: parsed.error.errors });
      }
      const record = await storage.upsertTrainingRecord(parsed.data);
      res.status(201).json(record);
    } catch (error) {
      console.error("Error creating training record:", error);
      res.status(500).json({ message: "Failed to create training record" });
    }
  });

  // PATCH /api/hr/training-records/:id - Update a training record
  app.patch('/api/hr/training-records/:id', isAuthenticated, async (req: any, res) => {
    try {
      const body = { ...req.body };
      if (body.trainingDocDate !== undefined) {
        body.trainingDocDate = body.trainingDocDate ? new Date(body.trainingDocDate) : null;
      }
      if (body.ssowDate !== undefined) {
        body.ssowDate = body.ssowDate ? new Date(body.ssowDate) : null;
      }
      if (body.riskAssessmentDate !== undefined) {
        body.riskAssessmentDate = body.riskAssessmentDate ? new Date(body.riskAssessmentDate) : null;
      }
      body.updatedById = req.user?.id;
      
      const record = await storage.updateTrainingRecord(req.params.id, body);
      if (!record) {
        return res.status(404).json({ message: "Training record not found" });
      }
      res.json(record);
    } catch (error) {
      console.error("Error updating training record:", error);
      res.status(500).json({ message: "Failed to update training record" });
    }
  });

  // PUT /api/hr/training-records/cell - Update a specific cell in the training matrix
  app.put('/api/hr/training-records/cell', isAuthenticated, async (req: any, res) => {
    try {
      const { employeeId, courseId, field, status, date } = req.body;
      
      if (!employeeId || !courseId || !field) {
        return res.status(400).json({ message: "employeeId, courseId, and field are required" });
      }
      
      const validFields = ['trainingDoc', 'ssow', 'riskAssessment'];
      if (!validFields.includes(field)) {
        return res.status(400).json({ message: "Invalid field. Must be one of: trainingDoc, ssow, riskAssessment" });
      }
      
      const record = await storage.updateTrainingCell({
        employeeId,
        courseId,
        field,
        status,
        date: date ? new Date(date) : null,
        updatedById: req.user?.id,
      });
      
      res.json(record);
    } catch (error) {
      console.error("Error updating training cell:", error);
      res.status(500).json({ message: "Failed to update training cell" });
    }
  });

  // ============================================
  // COSTING PORTAL ROUTES
  // ============================================

  // GET /api/costing/dashboard - Get dashboard stats
  app.get('/api/costing/dashboard', isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getCostingDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching costing dashboard:", error);
      res.status(500).json({ message: "Failed to fetch costing dashboard" });
    }
  });

  // GET /api/costing/products - Get all products
  app.get('/api/costing/products', isAuthenticated, async (req, res) => {
    try {
      const { category, activeOnly } = req.query;
      const products = await storage.getAllCostingProducts({
        category: category as string | undefined,
        activeOnly: activeOnly === 'false' ? false : true,
      });
      res.json(products);
    } catch (error) {
      console.error("Error fetching costing products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  // GET /api/costing/products/:id - Get a product
  app.get('/api/costing/products/:id', isAuthenticated, async (req, res) => {
    try {
      const product = await storage.getCostingProduct(req.params.id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Error fetching costing product:", error);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  // POST /api/costing/products - Create a product
  app.post('/api/costing/products', isAuthenticated, async (req, res) => {
    try {
      const parsed = insertCostingProductSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid product data", errors: parsed.error.errors });
      }
      const product = await storage.createCostingProduct(parsed.data);
      res.status(201).json(product);
    } catch (error) {
      console.error("Error creating costing product:", error);
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  // PATCH /api/costing/products/:id - Update a product
  app.patch('/api/costing/products/:id', isAuthenticated, async (req, res) => {
    try {
      const product = await storage.updateCostingProduct(req.params.id, req.body);
      res.json(product);
    } catch (error) {
      console.error("Error updating costing product:", error);
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  // DELETE /api/costing/products/:id - Delete a product
  app.delete('/api/costing/products/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteCostingProduct(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting costing product:", error);
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  // GET /api/costing/products/:id/cost-history - Get cost history for a product
  app.get('/api/costing/products/:id/cost-history', isAuthenticated, async (req, res) => {
    try {
      const history = await storage.getCostingCostHistory(req.params.id);
      res.json(history);
    } catch (error) {
      console.error("Error fetching cost history:", error);
      res.status(500).json({ message: "Failed to fetch cost history" });
    }
  });

  // POST /api/costing/cost-history - Create a cost history entry
  app.post('/api/costing/cost-history', isAuthenticated, async (req: any, res) => {
    try {
      const body = {
        ...req.body,
        dateEffective: req.body.dateEffective ? new Date(req.body.dateEffective) : new Date(),
        uploadedById: req.user?.id,
      };
      const parsed = insertCostingCostHistorySchema.safeParse(body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid cost history data", errors: parsed.error.errors });
      }
      const history = await storage.createCostingCostHistory(parsed.data);
      res.status(201).json(history);
    } catch (error) {
      console.error("Error creating cost history:", error);
      res.status(500).json({ message: "Failed to create cost history" });
    }
  });

  // GET /api/costing/cost-history/recent - Get recent cost updates
  app.get('/api/costing/cost-history/recent', isAuthenticated, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const history = await storage.getRecentCostUpdates(limit);
      res.json(history);
    } catch (error) {
      console.error("Error fetching recent cost updates:", error);
      res.status(500).json({ message: "Failed to fetch recent cost updates" });
    }
  });

  // GET /api/costing/customer-pricing - Get all customer pricing
  app.get('/api/costing/customer-pricing', isAuthenticated, async (req, res) => {
    try {
      const { companyId, productId, status, activeOnly } = req.query;
      const pricing = await storage.getAllCustomerPricing({
        companyId: companyId as string | undefined,
        productId: productId as string | undefined,
        status: status as string | undefined,
        activeOnly: activeOnly === 'false' ? false : true,
      });
      res.json(pricing);
    } catch (error) {
      console.error("Error fetching customer pricing:", error);
      res.status(500).json({ message: "Failed to fetch customer pricing" });
    }
  });

  // GET /api/costing/customer-pricing/:id - Get a customer pricing
  app.get('/api/costing/customer-pricing/:id', isAuthenticated, async (req, res) => {
    try {
      const pricing = await storage.getCustomerPricing(req.params.id);
      if (!pricing) {
        return res.status(404).json({ message: "Customer pricing not found" });
      }
      res.json(pricing);
    } catch (error) {
      console.error("Error fetching customer pricing:", error);
      res.status(500).json({ message: "Failed to fetch customer pricing" });
    }
  });

  // POST /api/costing/customer-pricing - Create a customer pricing
  app.post('/api/costing/customer-pricing', isAuthenticated, async (req: any, res) => {
    try {
      const body = {
        ...req.body,
        quotedDate: req.body.quotedDate ? new Date(req.body.quotedDate) : new Date(),
        lastRecalcAt: new Date(),
        createdById: req.user?.id,
      };
      const parsed = insertCostingCustomerPricingSchema.safeParse(body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid customer pricing data", errors: parsed.error.errors });
      }
      const pricing = await storage.createCustomerPricing(parsed.data);
      
      // Immediately recalculate margin
      const updated = await storage.recalculateCustomerPricingMargin(pricing.id);
      res.status(201).json(updated);
    } catch (error) {
      console.error("Error creating customer pricing:", error);
      res.status(500).json({ message: "Failed to create customer pricing" });
    }
  });

  // PATCH /api/costing/customer-pricing/:id - Update a customer pricing
  app.patch('/api/costing/customer-pricing/:id', isAuthenticated, async (req, res) => {
    try {
      const body = { ...req.body };
      if (body.quotedDate !== undefined) {
        body.quotedDate = body.quotedDate ? new Date(body.quotedDate) : null;
      }
      const pricing = await storage.updateCustomerPricing(req.params.id, body);
      
      // Recalculate margin after update
      const updated = await storage.recalculateCustomerPricingMargin(pricing.id);
      res.json(updated);
    } catch (error) {
      console.error("Error updating customer pricing:", error);
      res.status(500).json({ message: "Failed to update customer pricing" });
    }
  });

  // DELETE /api/costing/customer-pricing/:id - Delete a customer pricing
  app.delete('/api/costing/customer-pricing/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteCustomerPricing(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting customer pricing:", error);
      res.status(500).json({ message: "Failed to delete customer pricing" });
    }
  });

  // GET /api/costing/alerts - Get all pricing alerts
  app.get('/api/costing/alerts', isAuthenticated, async (req, res) => {
    try {
      const alerts = await storage.getPricingAlerts();
      res.json(alerts);
    } catch (error) {
      console.error("Error fetching pricing alerts:", error);
      res.status(500).json({ message: "Failed to fetch pricing alerts" });
    }
  });

  // POST /api/costing/recalculate-all - Recalculate all margins
  app.post('/api/costing/recalculate-all', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const result = await storage.recalculateAllMargins();
      res.json(result);
    } catch (error) {
      console.error("Error recalculating margins:", error);
      res.status(500).json({ message: "Failed to recalculate margins" });
    }
  });

  // POST /api/costing/customer-pricing/:id/recalculate - Recalculate a specific margin
  app.post('/api/costing/customer-pricing/:id/recalculate', isAuthenticated, async (req, res) => {
    try {
      const pricing = await storage.recalculateCustomerPricingMargin(req.params.id);
      res.json(pricing);
    } catch (error) {
      console.error("Error recalculating margin:", error);
      res.status(500).json({ message: "Failed to recalculate margin" });
    }
  });

  // POST /api/costing/upload-costs - Bulk upload costs from CSV
  app.post('/api/costing/upload-costs', isAuthenticated, isAdmin, upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const csvContent = req.file.buffer.toString('utf-8');
      const records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }) as Record<string, string>[];

      let created = 0;
      let updated = 0;
      let errors: string[] = [];

      for (const record of records) {
        try {
          const sku = record.sku || record.SKU || record.Sku;
          if (!sku) {
            errors.push(`Missing SKU in row: ${JSON.stringify(record)}`);
            continue;
          }

          // Check if product exists
          let product = await storage.getCostingProductBySku(sku);
          
          if (!product) {
            // Create new product
            product = await storage.createCostingProduct({
              sku,
              name: record.name || record.Name || sku,
              category: record.category || record.Category || 'General',
              unitOfMeasure: record.unit || record.Unit || 'each',
              currentCostPence: Math.round(parseFloat(record.cost || record.Cost || '0') * 100),
              baseCostComponentsPence: {},
              isActive: true,
            });
            created++;
          } else {
            updated++;
          }

          // Create cost history entry
          const costPence = Math.round(parseFloat(record.cost || record.Cost || '0') * 100);
          const costStackPence: Record<string, number> = {};
          
          // Parse cost components if provided
          if (record.material_cost) costStackPence.material = Math.round(parseFloat(record.material_cost) * 100);
          if (record.labour_cost) costStackPence.labour = Math.round(parseFloat(record.labour_cost) * 100);
          if (record.transport_cost) costStackPence.transport = Math.round(parseFloat(record.transport_cost) * 100);
          if (record.overhead_cost) costStackPence.overhead = Math.round(parseFloat(record.overhead_cost) * 100);

          await storage.createCostingCostHistory({
            productId: product.id,
            dateEffective: record.date ? new Date(record.date) : new Date(),
            totalCostPence: costPence,
            costStackPence,
            uploadedById: req.user?.id,
            changeReason: record.notes || 'CSV upload',
          });
        } catch (err: any) {
          errors.push(`Error processing row: ${err.message}`);
        }
      }

      // Recalculate all margins after bulk upload
      await storage.recalculateAllMargins();

      res.json({ 
        message: "Upload complete", 
        created, 
        updated,
        totalRows: records.length,
        errors: errors.slice(0, 10), // Return first 10 errors
        hasMoreErrors: errors.length > 10,
      });
    } catch (error) {
      console.error("Error uploading costs:", error);
      res.status(500).json({ message: "Failed to upload costs" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
