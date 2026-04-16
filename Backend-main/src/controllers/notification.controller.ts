import { Response } from 'express';
import { NotificationService } from '../services/notification.service';
import { AuthRequest } from '../middleware/auth.middleware';

const notificationService = new NotificationService();

export class NotificationController {
  async getMyNotifications(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autenticado' });
        return;
      }

      const limit = parseInt(req.query.limit as string) || 10;
      const notifications = await notificationService.getByUserId(req.user.userId, limit);

      res.status(200).json({
        notifications
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async markAsRead(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      await notificationService.markAsRead(id);

      res.status(200).json({
        message: 'Notificación marcada como leída'
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async markAllAsRead(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autenticado' });
        return;
      }

      await notificationService.markAllAsRead(req.user.userId);

      res.status(200).json({
        message: 'Todas las notificaciones marcadas como leídas'
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  // Endpoint para enviar un correo de prueba al ADMIN_EMAIL o a un email opcional
  async testEmail(req: AuthRequest, res: Response): Promise<void> {
    try {
      const to = (req.query.to as string) || process.env.ADMIN_EMAIL || 'admin@universidad.edu';
      // Crear una notificación ligera para aprovechar la lógica de envío
      const notification = await notificationService.create({
        userId: req.user ? req.user.userId : '',
        tipo: 'PLAN_PENDIENTE' as any,
        mensaje: `Correo de prueba enviado a ${to} desde el servidor`,
        asunto: 'Prueba de correo SGPM',
        enviarEmail: true
      } as any);

      // Si se quiere enviar a una dirección distinta, intentar enviar directo
      if (to && req.user && req.user.userId) {
        res.status(200).json({ message: 'Correo de prueba encolado', notification });
        return;
      }

      res.status(200).json({ message: 'Correo de prueba encolado', notification });
    } catch (error: any) {
      console.error('Error en testEmail controller:', error);
      res.status(500).json({ error: error.message || String(error) });
    }
  }
}
