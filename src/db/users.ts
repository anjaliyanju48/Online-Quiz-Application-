import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

export async function getOrCreateUser(params: {
  uid: string;
  email: string;
  displayName?: string;
  photoUrl?: string | null;
}) {
  try {
    const cleanName = (params.displayName ?? '').trim();
    const result = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: params.email,
        displayName: cleanName,
        photoUrl: params.photoUrl ?? null,
        lastLoginAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: params.email,
          ...(cleanName ? { displayName: cleanName } : {}),
          ...(params.photoUrl !== undefined ? { photoUrl: params.photoUrl } : {}),
          lastLoginAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Unable to sync user profile right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database user lookup failed:', error);
    throw new Error('Unable to load user profile right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function updateUserProfile(params: {
  uid: string;
  displayName?: string;
  usn?: string;
}) {
  try {
    const updates: { displayName?: string; usn?: string | null } = {};
    if (params.displayName !== undefined) {
      updates.displayName = params.displayName.trim();
    }
    if (params.usn !== undefined) {
      const cleanUsn = params.usn.trim().toUpperCase();
      updates.usn = cleanUsn || null;
    }

    const result = await db
      .update(users)
      .set(updates)
      .where(eq(users.uid, params.uid))
      .returning();
    return result[0] ?? null;
  } catch (error) {
    console.error('Database user profile update failed:', error);
    throw new Error('Unable to update user profile right now. Please try again later.', {
      cause: error,
    });
  }
}
