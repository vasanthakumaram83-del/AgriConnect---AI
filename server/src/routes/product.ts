import { Router } from 'express';
import { body } from 'express-validator';
import * as productController from '../controllers/productController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { uploadProductImages } from '../middleware/upload';

const router = Router();

router.get('/', productController.listProducts);
router.get('/farmer/my-listings', authenticate, authorize('farmer'), productController.getMyListings);
router.get('/:id', productController.getProductById);

router.post(
  '/',
  authenticate,
  authorize('farmer'),
  uploadProductImages.array('images', 5),
  [
    body('title').trim().notEmpty().withMessage('Product title is required'),
    body('category').notEmpty().withMessage('Category is required'),
    body('quantity').isFloat({ gt: 0 }).withMessage('Quantity must be greater than 0'),
    body('expectedPrice').isFloat({ gt: 0 }).withMessage('Expected price must be greater than 0'),
    body('minimumPrice').isFloat({ gt: 0 }).withMessage('Minimum price must be greater than 0'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('state').trim().notEmpty().withMessage('State is required'),
  ],
  validate,
  productController.createProduct
);

router.put('/:id', authenticate, authorize('farmer'), productController.updateProduct);
router.patch('/:id/status', authenticate, authorize('farmer', 'admin'), productController.updateProductStatus);
router.delete('/:id', authenticate, authorize('farmer'), productController.deleteProduct);

export default router;
