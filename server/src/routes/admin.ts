import { Router } from 'express';
import * as adminController from '../controllers/adminController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/stats', adminController.getDashboardStats);
router.get('/users', adminController.listUsers);
router.patch('/users/:id/verify', adminController.verifyUser);
router.patch('/users/:id/status', adminController.toggleUserStatus);
router.get('/products', adminController.getAllProducts);
router.get('/bids', adminController.getAllBids);
router.get('/transactions', adminController.getAllTransactions);
router.get('/payments', adminController.getAllPayments);
router.get('/audit-logs', adminController.getAuditLogs);

export default router;
