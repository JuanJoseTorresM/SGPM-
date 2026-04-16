import { AppDataSource } from '../database/data-source';
import { Evidencia } from '../entities/Evidencia';
import { PlanAccion } from '../entities/PlanAccion';
import { User } from '../entities/User';
import { NotificationService } from './notification.service';
import { NotificationType } from '../entities/Notification';
import { RoleType } from '../entities/Role';

export class EvidenciaService {
  private repo = AppDataSource.getRepository(Evidencia);
  private accionRepo = AppDataSource.getRepository(PlanAccion);
  private userRepo = AppDataSource.getRepository(User);
  private notificationService = new NotificationService();

  async subirEvidencia(accionId: string, file: Express.Multer.File, userId: string, comentario?: string): Promise<Evidencia> {
    const accion = await this.accionRepo.findOne({ where: { id: accionId }, relations: ['plan', 'plan.aprobaciones', 'plan.docente'] });
    const user = await this.userRepo.findOne({ where: { id: userId } });

    if (!accion || !user) throw new Error('Datos inválidos');

    // Validar que el comentario exista y tenga al menos 10 caracteres
    if (!comentario || comentario.trim().length < 10) {
      throw new Error('El comentario debe tener al menos 10 caracteres');
    }

    // Validar que el plan asociado haya sido aceptado por el docente
    const plan = accion.plan;
    if (!plan) {
      throw new Error('La acción no está asociada a un plan válido');
    }
    // Optional: ensure uploader is the docente assigned to the plan
    if ((plan as any).docente && (plan as any).docente.id !== userId) {
      throw new Error('Solo el docente asignado puede subir evidencias para este plan');
    }

    const aprobaciones = (plan as any).aprobaciones as Array<any> | undefined;
    const docenteAcepto = Array.isArray(aprobaciones) && aprobaciones.some(a => a.nivel === 'Docente' && a.aprobado === true);
    const estadoAceptado = ['Activo', 'EnProgreso', 'EnEjecucion'].includes(plan.estado);

    // Debug log (server console) to help trace why uploads are allowed/blocked
    // eslint-disable-next-line no-console
    console.log(`[EvidenciaService] plan.id=${plan.id} estado=${plan.estado} docenteAcepto=${docenteAcepto}`);
    // eslint-disable-next-line no-console
    console.log('[EvidenciaService] aprobaciones=', aprobaciones);

    if (!docenteAcepto && !estadoAceptado) {
      throw new Error('Debes aceptar el plan de mejoramiento para poder subir evidencias');
    }

    const evidencia = this.repo.create({
      accion,
      filename: file.originalname,
      path: file.path,
      comentario,
      uploadedBy: user,
    });
    return await this.repo.save(evidencia);
  }

  async obtenerPorAccion(accionId: string): Promise<Evidencia[]> {
    return this.repo.find({ where: { accion: { id: accionId } }, relations: ['uploadedBy'] });
  }

  async obtenerPorId(id: string): Promise<Evidencia | null> {
    return this.repo.findOne({ where: { id }, relations: ['uploadedBy', 'accion'] });
  }

  async rechazarEvidencia(evidenciaId: string, directorId: string, observacion: string): Promise<Evidencia> {
    const evidencia = await this.repo.findOne({ where: { id: evidenciaId }, relations: ['uploadedBy', 'accion', 'accion.plan', 'accion.plan.creadoPor'] });
    if (!evidencia) throw new Error('Evidencia no encontrada');

    const director = await this.userRepo.findOne({ where: { id: directorId }, relations: ['role'] });
    if (!director) throw new Error('Usuario no encontrado');
    if (director.role.nombre !== RoleType.DIRECTOR) {
      throw new Error('Solo un director puede rechazar evidencias');
    }

    // Verificar que el director sea el creador del plan asociado
    const plan = evidencia.accion?.plan as any;
    if (!plan) throw new Error('La evidencia no está asociada a un plan válido');
    if (!plan.creadoPor || plan.creadoPor.id !== directorId) {
      throw new Error('Solo el director que creó el plan puede rechazar la evidencia');
    }

    // Marcar como rechazada y guardar observación
    evidencia.rechazada = true;
    evidencia.observacionRechazo = observacion;
    await this.repo.save(evidencia);

    // Notificar al docente que subió la evidencia
    if (evidencia.uploadedBy) {
      await this.notificationService.create({
        userId: evidencia.uploadedBy.id,
        tipo: NotificationType.EVIDENCIA_RECHAZADA,
        asunto: 'Evidencia Rechazada',
        mensaje: `Su evidencia "${evidencia.filename}" ha sido rechazada. Observación: ${observacion}`,
        enviarEmail: true
      });
    }

    return evidencia;
  }
}
