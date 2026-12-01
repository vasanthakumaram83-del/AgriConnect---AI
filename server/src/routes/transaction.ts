import { Router } from 'express';
import * as transactionController from '../controllers/transactionController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, transactionController.getMyTransactions);
router.get('/admin', authenticate, authorize('admin'), transactionController.getAdminTransactions);
router.get('/:id', authenticate, transactionController.getTransactionById);
router.get('/:id/receipt', authenticate, transactionController.getTransactionReceipt);

router.post('/:id/pay', authenticate, authorize('buyer'), transactionController.payTransactionFromWallet);
router.post('/:id/payment-order', authenticate, authorize('buyer'), transactionController.createPaymentOrder);
router.post('/:id/verify-payment', authenticate, authorize('buyer'), transactionController.verifyRazorpayPayment);
router.post('/:id/payment-failed', authenticate, authorize('buyer'), transactionController.recordPaymentFailure);

router.patch('/:id/delivery-status', authenticate, transactionController.updateDeliveryStatus);
router.patch('/:id/settlement', authenticate, authorize('admin'), transactionController.updateSettlement);

export default router;
