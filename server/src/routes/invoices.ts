import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import * as invoiceController from '../controllers/invoiceController';

const router = Router();

router.use(authenticate);

router.get('/admin/reports', authorize('admin'), invoiceController.getAdminReport);
router.get('/admin/reports/export', authorize('admin'), invoiceController.exportAdminReport);

router.get('/', invoiceController.listInvoices);
router.get('/transaction/:transactionId', invoiceController.getInvoiceByTransaction);
router.get('/:id', invoiceController.getInvoiceById);
router.get('/:id/pdf', invoiceController.downloadInvoicePdf);

export default router;
