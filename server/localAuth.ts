import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import type { Express } from "express";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";
import { authService } from "./authService";
import type { User } from "@shared/schema";

const PgSession = connectPg(session);

interface SessionUser {
  id: string;
  email: string;
  role: string;
}

export async function setupLocalAuth(app: Express) {
  // Require SESSION_SECRET in environment
  if (!process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET environment variable is required for authentication');
  }

  // Setup session
  // Note: Session table is created via schema, so don't auto-create
  app.use(
    session({
      store: new PgSession({
        conString: process.env.DATABASE_URL!,
        createTableIfMissing: false, // Table created via SQL, not auto-create
      }),
      secret: process.env.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: {
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      },
    })
  );

  // Initialize passport
  app.use(passport.initialize());
  app.use(passport.session());

  // Configure local strategy
  passport.use(
    new LocalStrategy(
      {
        usernameField: 'email',
        passwordField: 'password',
      },
      async (email, password, done) => {
        try {
          // Get user by email
          const user = await storage.getUserByEmail(email);
          
          if (!user) {
            return done(null, false, { message: 'Invalid email or password' });
          }

          // Check if user has a password set
          if (!user.passwordHash) {
            return done(null, false, { message: 'Account has no password set. Please use password reset to set a password.' });
          }

          // Check if account is locked
          const isLocked = await authService.isAccountLocked(user.id);
          if (isLocked) {
            return done(null, false, { message: 'Account is locked due to too many failed login attempts. Please try again later.' });
          }

          // Verify password
          const isValid = await authService.verifyPassword(password, user.passwordHash);
          
          if (!isValid) {
            // Record failed login attempt
            await authService.recordFailedLogin(user.id);
            return done(null, false, { message: 'Invalid email or password' });
          }

          // Record successful login
          await authService.recordSuccessfulLogin(user.id);

          // Return user data (don't include password hash)
          const sessionUser: SessionUser = {
            id: user.id,
            email: user.email!,
            role: user.role,
          };

          return done(null, sessionUser);
        } catch (error) {
          return done(error);
        }
      }
    )
  );

  // Serialize user to session
  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  // Deserialize user from session
  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      if (!user) {
        return done(null, false);
      }
      
      const sessionUser: SessionUser = {
        id: user.id,
        email: user.email!,
        role: user.role,
      };
      
      done(null, sessionUser);
    } catch (error) {
      done(error);
    }
  });
}

// Middleware to check if user is authenticated
export function isAuthenticated(req: any, res: any, next: any) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: 'Unauthorized' });
}

// Middleware to check if user is admin
export function isAdmin(req: any, res: any, next: any) {
  if (req.isAuthenticated() && req.user?.role === 'admin') {
    return next();
  }
  res.status(403).json({ message: 'Forbidden' });
}
