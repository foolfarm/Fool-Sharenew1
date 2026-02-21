import { users, type User, type UpsertUser } from "@shared/models/auth";
import { db } from "../../db";
import { eq, sql } from "drizzle-orm";

// Interface for auth storage operations
// (IMPORTANT) These user operations are mandatory for Replit Auth.
export interface IAuthStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
}

class AuthStorage implements IAuthStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  private async generateUniqueNickname(firstName?: string | null, lastName?: string | null): Promise<string | null> {
    const base = (
      (firstName || "").slice(0, 3) +
      (lastName || "").slice(0, 3)
    ).toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!base) return null;

    const existing = await db.select().from(users).where(eq(users.nickname, base));
    if (existing.length === 0) return base;

    for (let i = 0; i < 20; i++) {
      const candidate = base + Math.floor(Math.random() * 9999);
      const check = await db.select().from(users).where(eq(users.nickname, candidate));
      if (check.length === 0) return candidate;
    }
    return base + Date.now().toString(36).slice(-4);
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    if (!userData.nickname && (userData.firstName || userData.lastName)) {
      userData.nickname = await this.generateUniqueNickname(userData.firstName, userData.lastName);
    }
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
