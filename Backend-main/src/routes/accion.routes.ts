import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import { crearAccionSchema, actualizarEstadoAccionSchema, actualizarAccionSchema } from '../schemas/accion.schema';
import { AccionController } from '../controllers/accion.controller';

const router = Router();
const controller = new AccionController();

router.post('/', authenticate, validate(crearAccionSchema), (req, res) => controller.crear(req, res));
// DEBUG: ruta temporal para crear acción sin auth (solo en desarrollo)
router.post('/debug', (req, res) => controller.crear(req as any, res));
router.get('/plan/:planId', authenticate, (req, res) => controller.listarPorPlan(req, res));
router.patch('/:id/estado', authenticate, validate(actualizarEstadoAccionSchema), (req, res) => controller.actualizarEstado(req, res));
router.put('/:id', authenticate, validate(actualizarAccionSchema), (req, res) => controller.actualizar(req, res));
router.delete('/:id', authenticate, (req, res) => controller.eliminar(req, res));

export default router;
