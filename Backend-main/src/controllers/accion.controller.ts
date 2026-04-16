import { Request, Response } from 'express';
import { AccionService } from '../services/accion.service';
import { AuthRequest } from '../middleware/auth.middleware';

const accionService = new AccionService();

export class AccionController {
  async crear(req: AuthRequest, res: Response): Promise<void> {
    try {
      console.log('POST /api/acciones - body:', req.body);
      console.log('POST /api/acciones - auth user:', req.user ? { userId: req.user.userId, email: req.user.email } : null);
      const { planId, descripcion, fechaObjetivo } = req.body;
      const accion = await accionService.crearAccion(planId, descripcion, fechaObjetivo);
      // Return updated list of acciones for the plan so the client can refresh UI immediately
      const acciones = await accionService.obtenerPorPlan(planId);
      res.status(201).json({ message: 'Acción agregada', accion, acciones });
    } catch (error: any) {
      console.error('Error en crear /api/acciones:', error?.message ?? error);
      res.status(400).json({ error: error.message });
    }
  }

  async listarPorPlan(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { planId } = req.params as { planId: string };
      const acciones = await accionService.obtenerPorPlan(planId);
      res.status(200).json({ acciones });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async actualizarEstado(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      const { estado } = req.body;
      const accion = await accionService.actualizarEstado(id, estado);
      res.status(200).json({ message: 'Estado actualizado', accion });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async actualizar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      const { descripcion, fechaObjetivo } = req.body;
      const parsedDate = fechaObjetivo ? new Date(fechaObjetivo) : undefined;
      const accion = await accionService.actualizarAccion(id, descripcion, parsedDate);
      res.status(200).json({ message: 'Acción actualizada', accion });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async eliminar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      await accionService.eliminarAccion(id);
      res.status(200).json({ message: 'Acción eliminada' });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
}
