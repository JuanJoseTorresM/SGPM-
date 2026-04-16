import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { validate } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';
import { loginSchema, registerSchema, changePasswordSchema } from '../schemas/auth.schema';

const router = Router();
const authController = new AuthController();

router.post('/register', validate(registerSchema), (req, res) => authController.register(req, res));
router.post('/login', validate(loginSchema), (req, res) => authController.login(req, res));
router.get('/profile', authenticate, (req, res) => authController.getProfile(req, res));
router.post('/change-password', authenticate, validate(changePasswordSchema), (req, res) => authController.changePassword(req, res));
router.get('/users', authenticate, (req, res) => authController.getAllUsers(req, res));
router.put('/users/:id', authenticate, (req, res) => authController.updateUser(req, res));
router.patch('/users/:id/deactivate', authenticate, (req, res) => authController.deactivateUser(req, res));
router.patch('/users/:id/activate', authenticate, (req, res) => authController.activateUser(req, res));
router.delete('/users/:id', authenticate, (req, res) => authController.deleteUser(req, res));

export default router;
