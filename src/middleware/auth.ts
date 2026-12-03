import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getUserByEmail, getUserById } from '../db/users.ts';
import type { UserRole } from '../types.ts';

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export interface VerifiedSession {
  userId: string;
  uid?: string;
  email: string;
  role: UserRole;
  authProvider: 'firebase' | 'session';
}

export interface AuthRequest extends Request {
  auth?: VerifiedSession;
}

interface SessionPayload {
  userId: string;
  email: string;
  role: UserRole;
  exp: number;
}

export function issueSessionToken(
  userId: string,
  email: string,
  role: UserRole
): string {
  const payload: SessionPayload = {
    userId,
    email,
    role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `sav_${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  if (!token.startsWith('sav_')) return null;
  const raw = token.slice(4);
  const dotIdx = raw.indexOf('.');
  if (dotIdx === -1) return null;
  const encoded = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8')
    ) as SessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function resolveBearerToken(token: string): Promise<VerifiedSession | null> {
  // 1. Check server-signed session token
  if (token.startsWith('sav_')) {
    const session = verifySessionToken(token);
    if (!session) return null;
    const dbUser = await getUserById(session.userId);
    return {
      userId: session.userId,
      email: session.email,
      role: dbUser?.role || session.role,
      authProvider: 'session',
    };
  }

  // 2. Verify Firebase ID token via Admin SDK
  const decodedToken = await adminAuth.verifyIdToken(token);
  const email = (decodedToken.email || '').toLowerCase();
  const dbUser = email ? await getUserByEmail(email) : null;
  return {
    userId: dbUser?.id || decodedToken.uid,
    uid: decodedToken.uid,
    email,
    role: dbUser?.role || 'customer',
    authProvider: 'firebase',
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
    return;
  }

  const token = authHeader.split('Bearer ')[1]?.trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty authentication token' });
    return;
  }

  try {
    const verified = await resolveBearerToken(token);
    if (!verified) {
      res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
      return;
    }
    req.auth = verified;
    next();
  } catch (error) {
    console.error('Error verifying authentication token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid authentication token' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split('Bearer ')[1]?.trim();
    if (token) {
      try {
        const verified = await resolveBearerToken(token);
        if (verified) {
          req.auth = verified;
        }
      } catch {
        // Proceed unauthenticated for optional public reads
      }
    }
  }
  next();
};
