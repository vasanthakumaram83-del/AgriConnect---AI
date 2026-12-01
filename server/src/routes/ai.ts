import { Router } from 'express';
import { body } from 'express-validator';
import multer from 'multer';
import * as aiController from '../controllers/aiController';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { aiLimiter } from '../middleware/rateLimiter';
import { BadRequestError } from '../utils/errors';

const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max audio upload
  fileFilter: (_req, file, cb) => {
    const allowed = ['audio/webm', 'audio/wav', 'audio/mpeg', 'audio/mp3', 'audio/ogg', 'audio/mp4', 'audio/x-m4a'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new BadRequestError('Unsupported audio format. Allowed: webm, wav, mp3, ogg, m4a.', 'INVALID_AUDIO_TYPE'));
    }
  },
});

const router = Router();

router.get('/languages', aiController.getLanguages);
router.get('/voice/capabilities', aiController.getVoiceCapabilitiesHandler);
router.get('/history', authenticate, aiController.getHistory);
router.delete('/history', authenticate, aiController.clearHistory);
router.get('/recommendations/:farmerId', authenticate, aiController.getRecommendations);
router.post(
  '/chat',
  authenticate,
  aiLimiter,
  [body('message').trim().notEmpty().withMessage('Message cannot be empty')],
  validate,
  aiController.chat
);
router.post('/voice/stt', authenticate, aiLimiter, audioUpload.single('audio'), aiController.speechToTextHandler);
router.post(
  '/voice/tts',
  authenticate,
  aiLimiter,
  [body('text').trim().notEmpty().withMessage('Text cannot be empty')],
  validate,
  aiController.textToSpeechHandler
);

export default router;
