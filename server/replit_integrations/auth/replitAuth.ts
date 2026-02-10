import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import createMemoryStore from "memorystore";
import { authStorage } from "./storage";
import { comparePassword } from "./passwordUtils";
import type { User } from "@shared/schema";

const MemoryStore = createMemoryStore(session);

/**
 * Get session middleware configuration
 */
export async function getSession() {
  console.log("getSession: Starting session setup...");
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week

  let sessionStore;
  if (process.env.DATABASE_URL) {
    console.log("getSession: Using PG store (DATABASE_URL present)");
    const connectPg = await import("connect-pg-simple");
    const pgStore = connectPg.default(session);
    sessionStore = new pgStore({
      conString: process.env.DATABASE_URL,
      tableName: "session",
      createTableIfMissing: true,
      ttl: sessionTtl / 1000,
    });
  } else {
    console.log("getSession: Using MemoryStore (No DATABASE_URL)");
    sessionStore = new MemoryStore({
      checkPeriod: sessionTtl,
    });
  }

  console.log("getSession: Configuring session middleware...");
  return session({
    store: sessionStore,
    secret: process.env.SESSION_SECRET || "dev-secret-change-in-production",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production", // HTTPS only in production
      httpOnly: true, // Prevent XSS attacks
      maxAge: sessionTtl,
      sameSite: "strict", // CSRF protection
    },
  });
}

/**
 * Middleware to check if user is authenticated
 */
export const isAuthenticated: RequestHandler = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Unauthorized" });
};

/**
 * Setup Passport Local authentication
 */
export async function setupAuth(app: Express) {
  console.log("setupAuth: Starting...");

  // Configure session middleware
  console.log("setupAuth: Getting session middleware...");
  const sessionMiddleware = await getSession();
  app.use(sessionMiddleware);

  // Initialize Passport
  console.log("setupAuth: Initializing passport...");
  app.use(passport.initialize());
  app.use(passport.session());

  // Serialize user to session
  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  // Deserialize user from session
  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await authStorage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  // Configure Passport Local Strategy
  passport.use(
    new LocalStrategy(
      {
        usernameField: "email",
        passwordField: "password",
      },
      async (email, password, done) => {
        try {
          // Find user by email
          const user = await authStorage.getUserByEmail(email);

          if (!user) {
            return done(null, false, { message: "Invalid email or password" });
          }

          // Check if user has a password (for backwards compatibility)
          if (!user.passwordHash) {
            return done(null, false, { message: "Password not set for this account" });
          }

          // Verify password
          const isValidPassword = await comparePassword(password, user.passwordHash);

          if (!isValidPassword) {
            return done(null, false, { message: "Invalid email or password" });
          }

          // Success
          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    )
  );

  console.log("setupAuth: Passport Local strategy configured successfully");
}
