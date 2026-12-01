import { Router, Request, Response } from 'express';
import { fetchFeaturesFromRollout } from '../services/rolloutService.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

/**
 * GET /api/features
 * Protected endpoint consumed by the authenticated DemoStore frontend.
 * Uses the authenticated user's immutable database ID as the SDK rollout userId.
 */
router.get('/features', requireAuth, async (req: Request, res: Response) => {
  const result = await fetchFeaturesFromRollout(req.user!.id);
  res.json(result);
});

export default router;
