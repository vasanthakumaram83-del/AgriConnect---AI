import { Router } from 'express';
import { body } from 'express-validator';
import * as equipmentController from '../controllers/equipmentController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

router.get('/', equipmentController.listEquipment);
router.get('/orders/my-orders', authenticate, equipmentController.getMyEquipmentOrders);
router.get('/:id', equipmentController.getEquipmentById);

router.post(
  '/',
  authenticate,
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Equipment name is required'),
    body('category').trim().notEmpty().withMessage('Category is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('price').isFloat({ min: 1 }).withMessage('Valid price is required'),
    body('seller').trim().notEmpty().withMessage('Seller is required'),
    body('brand').trim().notEmpty().withMessage('Brand is required'),
  ],
  validate,
  equipmentController.createEquipment
);

router.patch('/:id', authenticate, authorize('admin'), equipmentController.updateEquipment);
router.delete('/:id', authenticate, authorize('admin'), equipmentController.deleteEquipment);

router.post(
  '/orders',
  authenticate,
  [
    body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
    body('shippingAddress').trim().notEmpty().withMessage('Shipping address is required'),
  ],
  validate,
  equipmentController.placeEquipmentOrder
);

export default router;
