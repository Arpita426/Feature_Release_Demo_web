import { Router } from 'express';
import { hashPassword, signJwt, verifyPassword } from '../utils/auth.js';
import { createUser, findUserByEmail, toPublicUser } from '../models/userStore.js';
import { requireAuth } from '../middleware/authMiddleware.js';
const router = Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
router.post('/register', async (req, res) => {
    try {
        const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = typeof req.body?.password === 'string' ? req.body.password : '';
        const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : undefined;
        if (!fullName || fullName.length < 2) {
            res.status(400).json({ success: false, message: 'Full name must be at least 2 characters' });
            return;
        }
        if (!email || !EMAIL_REGEX.test(email)) {
            res.status(400).json({ success: false, message: 'Please provide a valid email address' });
            return;
        }
        if (!password || password.length < 6) {
            res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
            return;
        }
        if (confirmPassword !== undefined && password !== confirmPassword) {
            res.status(400).json({ success: false, message: 'Passwords do not match' });
            return;
        }
        const existing = await findUserByEmail(email);
        if (existing) {
            res.status(409).json({ success: false, message: 'An account with this email already exists' });
            return;
        }
        const passwordHash = await hashPassword(password);
        const created = await createUser({ fullName, email, passwordHash });
        const publicUser = toPublicUser(created);
        const token = signJwt({ id: publicUser.id, email: publicUser.email });
        res.status(201).json({
            success: true,
            data: {
                token,
                user: publicUser,
            },
        });
    }
    catch (err) {
        const statusCode = typeof err === 'object' && err !== null && 'statusCode' in err
            ? Number(err.statusCode) || 500
            : 500;
        const message = statusCode === 409 && err instanceof Error ? err.message : 'Registration failed';
        res.status(statusCode).json({ success: false, message });
    }
});
router.post('/login', async (req, res) => {
    try {
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = typeof req.body?.password === 'string' ? req.body.password : '';
        if (!email || !EMAIL_REGEX.test(email) || !password) {
            res.status(400).json({ success: false, message: 'Email and password are required' });
            return;
        }
        const user = await findUserByEmail(email);
        if (!user) {
            res.status(401).json({ success: false, message: 'Invalid email or password' });
            return;
        }
        const valid = await verifyPassword(password, user.passwordHash);
        if (!valid) {
            res.status(401).json({ success: false, message: 'Invalid email or password' });
            return;
        }
        const publicUser = toPublicUser(user);
        const token = signJwt({ id: publicUser.id, email: publicUser.email });
        res.status(200).json({
            success: true,
            data: {
                token,
                user: publicUser,
            },
        });
    }
    catch {
        res.status(500).json({ success: false, message: 'Login failed' });
    }
});
router.get('/me', requireAuth, (req, res) => {
    res.status(200).json({
        success: true,
        data: {
            user: req.user,
        },
    });
});
router.post('/logout', (_req, res) => {
    res.status(200).json({
        success: true,
        message: 'Logged out successfully',
    });
});
export default router;
