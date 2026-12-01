import { NextFunction, Request, Response } from 'express';
import { verifyJwt } from '../utils/auth.js';
import { findUserById, toPublicUser } from '../models/userStore.js';

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  const payload = verifyJwt(token);
  if (!payload) {
    res.status(401).json({ success: false, message: 'Invalid or expired session token' });
    return;
  }

  const user = await findUserById(payload.sub);
  if (!user) {
    res.status(401).json({ success: false, message: 'User account no longer exists' });
    return;
  }

  req.user = toPublicUser(user);
  next();
}
