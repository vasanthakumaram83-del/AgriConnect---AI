import { Router } from 'express';
import * as marketController from '../controllers/marketController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// ─── Public / Any-authenticated endpoints ───
router.get('/prices', marketController.getPrices);
router.get('/trends', marketController.getTrends);
router.get('/multi-trends', marketController.getMultiTrends);
router.get('/demand', marketController.getDemand);
router.get('/forecast/:crop', marketController.getForecast);
router.get('/recommendations', marketController.getRecommendations);
router.get('/insights', marketController.getInsights);
router.get('/crops', marketController.getCrops);
router.get('/locations', marketController.getLocations);

// ─── Admin-only endpoints ───
router.get('/admin/prices', authenticate, authorize('admin'), marketController.adminGetPrices);
router.get('/admin/stats', authenticate, authorize('admin'), marketController.adminGetStats);
router.post('/admin/prices', authenticate, authorize('admin'), marketController.adminCreatePrice);
router.put('/admin/prices/:id', authenticate, authorize('admin'), marketController.adminUpdatePrice);
router.delete('/admin/prices/:id', authenticate, authorize('admin'), marketController.adminDeletePrice);
router.get('/admin/markets', authenticate, authorize('admin'), marketController.adminGetMarkets);
router.post('/admin/markets', authenticate, authorize('admin'), marketController.adminCreateMarket);
router.delete('/admin/markets/:id', authenticate, authorize('admin'), marketController.adminDeleteMarket);

export default router;
