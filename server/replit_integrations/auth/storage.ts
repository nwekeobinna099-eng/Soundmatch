import { users, type User, type UpsertUser } from "@shared/models/auth";
// import { db } from "../../db";
import { eq } from "drizzle-orm";

// Interface for auth storage operations
// (IMPORTANT) These user operations are mandatory for Replit Auth.
export interface IAuthStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
}

class AuthStorage implements IAuthStorage {
  private users = new Map<string, User>();

  async getUser(id: string): Promise<User | undefined> {
    if (!process.env.DATABASE_URL) {
      return this.users.get(id);
    }
    const { db } = await import("../../db");
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    if (!process.env.DATABASE_URL) {
      return Array.from(this.users.values()).find(u => u.email === email);
    }
    const { db } = await import("../../db");
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    if (!process.env.DATABASE_URL) {
      // Generate ID if not provided (for new users)
      const id = userData.id || `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const existing = this.users.get(id);
      const user: User = {
        id,
        email: userData.email || null,
        firstName: userData.firstName || null,
        lastName: userData.lastName || null,
        profileImageUrl: userData.profileImageUrl || null,
        passwordHash: userData.passwordHash || existing?.passwordHash || null,
        createdAt: existing?.createdAt || new Date(),
        updatedAt: new Date(),
        isAdmin: existing?.isAdmin || false
      };
      this.users.set(id, user);
      return user;
    }

    const { db } = await import("../../db");
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }
}

export const authStorage = new AuthStorage();
