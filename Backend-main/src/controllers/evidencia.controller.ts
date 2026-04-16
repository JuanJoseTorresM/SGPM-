import { Response } from 'express';
import { EvidenciaService } from '../services/evidencia.service';
import { AuthRequest } from '../middleware/auth.middleware';
import type { Express } from 'express';

const evidenciaService = new EvidenciaService();

export class EvidenciaController {
  async subir(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { accionId, comentario } = req.body;
      const file = req.file as Express.Multer.File;
      if (!req.user) {
        res.status(401).json({ error: 'No autenticado' });
        return;
      }
      if (!file) {
        res.status(400).json({ error: 'Archivo no proporcionado' });
        return;
      }
      if (!comentario || comentario.trim().length === 0) {
        res.status(400).json({ error: 'El comentario es obligatorio' });
        return;
      }

      const evidencia = await evidenciaService.subirEvidencia(accionId, file, req.user.userId, comentario);
      res.status(201).json({ message: 'Evidencia subida', evidencia });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async listarPorAccion(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { accionId } = req.params as { accionId: string };
      const evidencias = await evidenciaService.obtenerPorAccion(accionId);
      res.status(200).json({ evidencias });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async rechazar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      const { observacion } = req.body;
      if (!req.user) {
        res.status(401).json({ error: 'No autenticado' });
        return;
      }
      if (!observacion || observacion.trim().length === 0) {
        res.status(400).json({ error: 'La observación es obligatoria' });
        return;
      }
      const evidencia = await evidenciaService.rechazarEvidencia(id, req.user.userId, observacion.trim());
      res.status(200).json({ message: 'Evidencia rechazada', evidencia });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async descargar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      const evidencia = await evidenciaService.obtenerPorId(id);
      if (!evidencia) {
        res.status(404).json({ error: 'Evidencia no encontrada' });
        return;
      }

      // Security: only allow download if requester is uploader or plan's docente or creator? For now allow authenticated users.
      const filePath = evidencia.path;
      const fileName = evidencia.filename || 'evidencia';
      return res.download(filePath, fileName, (err) => {
        if (err) {
          res.status(500).json({ error: 'Error al descargar el archivo' });
        }
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}
