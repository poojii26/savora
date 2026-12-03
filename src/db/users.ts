import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';
import type { UserAccount, UserRole } from '../types.ts';

const ADMIN_EMAILS = new Set(['adonipoojitha@gmail.com', 'admin@savora.in']);

function mapDbUser(row: typeof users.$inferSelect): UserAccount {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: (row.role as UserRole) || 'customer',
    status: row.status === 'Suspended' ? 'Suspended' : 'Active',
    addresses: Array.isArray(row.addresses) ? row.addresses : [],
    activeAddress: row.activeAddress,
    tastePreferences: Array.isArray(row.tastePreferences) ? row.tastePreferences : [],
    allergies: Array.isArray(row.allergies) ? row.allergies : [],
    restaurantId: row.restaurantId || undefined,
    joinedDate: row.joinedDate,
  };
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string
): Promise<UserAccount> {
  try {
    const cleanEmail = email.trim().toLowerCase();
    const existingByUid = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existingByUid.length > 0) {
      const updated = await db
        .update(users)
        .set({ email: cleanEmail })
        .where(eq(users.uid, uid))
        .returning();
      return mapDbUser(updated[0]);
    }

    const existingByEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    if (existingByEmail.length > 0) {
      const updated = await db
        .update(users)
        .set({ uid })
        .where(eq(users.id, existingByEmail[0].id))
        .returning();
      return mapDbUser(updated[0]);
    }

    const defaultRole: UserRole = ADMIN_EMAILS.has(cleanEmail) ? 'admin' : 'customer';
    const newId = `USR-${Math.floor(300 + Math.random() * 600)}`;
    const defaultAddress = '42, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038';

    const inserted = await db
      .insert(users)
      .values({
        id: newId,
        uid,
        name: displayName?.trim() || cleanEmail.split('@')[0] || 'Savora Diner',
        email: cleanEmail,
        phone: '+91 98450 22190',
        role: defaultRole,
        status: 'Active',
        addresses: [defaultAddress],
        activeAddress: defaultAddress,
        tastePreferences: ['Spicy', 'Umami'],
        allergies: [],
        joinedDate: new Date().toISOString().slice(0, 10),
      })
      .onConflictDoUpdate({
        target: users.email,
        set: { uid },
      })
      .returning();

    return mapDbUser(inserted[0]);
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getUserById(id: string): Promise<UserAccount | null> {
  try {
    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return rows.length > 0 ? mapDbUser(rows[0]) : null;
  } catch (error) {
    console.error('Database query failed in getUserById:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getUserByEmail(email: string): Promise<UserAccount | null> {
  try {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email.trim().toLowerCase()))
      .limit(1);
    return rows.length > 0 ? mapDbUser(rows[0]) : null;
  } catch (error) {
    console.error('Database query failed in getUserByEmail:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
