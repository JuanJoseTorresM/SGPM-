import { AppDataSource } from '../database/data-source';
import { PlanMejora } from '../entities/PlanMejora';
import { User } from '../entities/User';
import { Incidencia } from '../entities/incidencias';
import { Aprobacion } from '../entities/Aprobacion';
import { RoleType } from '../entities/Role';
import { AuditService } from './audit.service';
import { NotificationService } from './notification.service';
import { NotificationType } from '../entities/Notification';

export class PlanService {
  private planRepo = AppDataSource.getRepository(PlanMejora);
  private userRepo = AppDataSource.getRepository(User);
  private incidenciaRepo = AppDataSource.getRepository(Incidencia);
  private aprobacionRepo = AppDataSource.getRepository(Aprobacion);
  private auditService = new AuditService();
  private notificationService = new NotificationService();

  async crearPlan(data: {
    titulo: string;
    descripcion: string;
    docenteId: string;
    directorId: string;
    incidenciaId?: string;
  }): Promise<PlanMejora> {
    const docente = await this.userRepo.findOne({
      where: { id: data.docenteId },
      relations: ['school', 'role']
    });
    if (!docente) throw new Error('Docente no encontrado');
    if (docente.role.nombre !== RoleType.DOCENTE) {
      throw new Error('El usuario asignado debe ser un docente');
    }

    const director = await this.userRepo.findOne({
      where: { id: data.directorId },
      relations: ['role']
    });
    if (!director) throw new Error('Director no encontrado');

    const incidencia = data.incidenciaId
      ? await this.incidenciaRepo.findOne({ where: { id: data.incidenciaId } })
      : null;

    // El plan inicia en estado PendienteDecano
    const plan = this.planRepo.create({
      titulo: data.titulo,
      descripcion: data.descripcion,
      docente,
      creadoPor: director,
      incidencia,
      estado: 'PendienteDecano',
    });

    const savedPlan = await this.planRepo.save(plan);

    // Registrar en auditoría
    await this.auditService.registrarCreacionPlan(
      savedPlan.id,
      savedPlan.titulo,
      `${docente.nombre} ${docente.apellido}`,
      director.id
    );

    // Notificar al decano de la facultad del docente
    if (docente.schoolId) {
      const decano = await this.userRepo.findOne({
        where: {
          schoolId: docente.schoolId,
          role: { nombre: RoleType.DECANO }
        },
        relations: ['role']
      });

      if (decano) {
        await this.notificationService.create({
          userId: decano.id,
          tipo: NotificationType.PLAN_PENDIENTE,
          asunto: 'Nuevo Plan de Mejora Pendiente de Aprobación',
          mensaje: `Se ha creado un nuevo plan de mejora "${savedPlan.titulo}" para el docente ${docente.nombre} ${docente.apellido} que requiere su aprobación.`,
          enviarEmail: true
        });
      }
    }

    // Retornar el plan con las relaciones cargadas
    return await this.planRepo.findOne({
      where: { id: savedPlan.id },
      relations: ['docente', 'docente.school', 'creadoPor', 'incidencia']
    }) as PlanMejora;
  }

  async devolverPlanADocente(id: string, directorId: string): Promise<PlanMejora> {
    const plan = await this.planRepo.findOne({ where: { id }, relations: ['docente', 'creadoPor'] });
    if (!plan) throw new Error('Plan no encontrado');

    const director = await this.userRepo.findOne({ where: { id: directorId }, relations: ['role'] });
    if (!director || director.role.nombre !== RoleType.DIRECTOR) {
      throw new Error('Solo un director puede devolver el plan al docente');
    }

    if (plan.creadoPor.id !== directorId) {
      throw new Error('Solo el director que creó el plan puede devolverlo al docente');
    }

    // Cambiar estado para que el docente pueda subir evidencias
    plan.estado = 'EnProgreso';
    await this.planRepo.save(plan);

    // Notificar al docente para que suba evidencias nuevamente
    if (plan.docente) {
      await this.notificationService.create({
        userId: plan.docente.id,
        tipo: NotificationType.PLAN_ACTIVO,
        asunto: 'Plan devuelto para ajustes',
        mensaje: `El plan de mejora "${plan.titulo}" ha sido devuelto por el director para que subas evidencias y realices los ajustes necesarios.`,
        enviarEmail: true
      });
    }

    return await this.planRepo.findOne({ where: { id }, relations: ['docente', 'docente.school', 'creadoPor', 'aprobaciones'] }) as PlanMejora;
  }

  async obtenerPorId(id: string): Promise<PlanMejora | null> {
    return this.planRepo.findOne({
      where: { id },
      relations: ['docente', 'incidencia', 'acciones', 'aprobaciones'],
    });
  }

  async listarPlanes(): Promise<PlanMejora[]> {
    return this.planRepo.find({
      relations: ['docente', 'docente.school', 'incidencia', 'acciones', 'aprobaciones'],
      order: { createdAt: 'DESC' }
    });
  }

  async listarPlanesPorDocente(docenteId: string): Promise<PlanMejora[]> {
    // Mostrar planes activos, en progreso, completados y rechazados al docente
    return this.planRepo
      .createQueryBuilder('plan')
      .leftJoinAndSelect('plan.docente', 'docente')
      .leftJoinAndSelect('plan.incidencia', 'incidencia')
      .leftJoinAndSelect('plan.acciones', 'acciones')
      .leftJoinAndSelect('acciones.evidencias', 'evidencias')
      .leftJoinAndSelect('plan.aprobaciones', 'aprobaciones')
      .leftJoinAndSelect('plan.creadoPor', 'creadoPor')
      .where('docente.id = :docenteId', { docenteId })
      .andWhere('plan.estado IN (:...estados)', {
        estados: ['Activo', 'EnProgreso', 'Completado', 'RechazadoDocente', 'Cerrado', 'Borrador', 'Abierto']
      })
      .orderBy('plan.createdAt', 'DESC')
      .getMany();
  }

  async listarPlanesPendientesDecano(decanoId: string): Promise<PlanMejora[]> {
    const decano = await this.userRepo.findOne({
      where: { id: decanoId },
      relations: ['school', 'role']
    });
    if (!decano || decano.role.nombre !== RoleType.DECANO) {
      throw new Error('Usuario no es decano');
    }

    // Obtener planes pendientes de la facultad del decano usando query builder
    return this.planRepo
      .createQueryBuilder('plan')
      .leftJoinAndSelect('plan.docente', 'docente')
      .leftJoinAndSelect('docente.school', 'school')
      .leftJoinAndSelect('plan.creadoPor', 'creadoPor')
      .leftJoinAndSelect('plan.incidencia', 'incidencia')
      .leftJoinAndSelect('plan.aprobaciones', 'aprobaciones')
      .leftJoinAndSelect('aprobaciones.aprobadoPor', 'aprobadoPor')
      .where('plan.estado = :estado', { estado: 'PendienteDecano' })
      .andWhere('docente.schoolId = :schoolId', { schoolId: decano.schoolId })
      .orderBy('plan.createdAt', 'DESC')
      .getMany();
  }

  async listarPlanesRechazadosPorDirector(directorId: string): Promise<PlanMejora[]> {
    // Planes rechazados por decano que fueron creados por este director
    return this.planRepo.find({
      where: {
        estado: 'RechazadoDecano',
        creadoPor: { id: directorId }
      },
      relations: ['docente', 'docente.school', 'creadoPor', 'incidencia', 'aprobaciones', 'aprobaciones.aprobadoPor'],
      order: { createdAt: 'DESC' }
    });
  }

  async enviarARevision(id: string): Promise<PlanMejora> {
    const plan = await this.planRepo.findOne({ where: { id } });
    if (!plan) throw new Error('Plan no encontrado');
    plan.estado = 'EnRevisión';
    return await this.planRepo.save(plan);
  }

  async aprobarPorDecano(id: string, decanoId: string, aprobado: boolean, comentarios?: string): Promise<PlanMejora> {
    const plan = await this.planRepo.findOne({
      where: { id },
      relations: ['docente', 'docente.school', 'creadoPor']
    });
    const decano = await this.userRepo.findOne({
      where: { id: decanoId },
      relations: ['role', 'school']
    });

    if (!plan) throw new Error('Plan no encontrado');
    if (!decano) throw new Error('Decano no encontrado');
    if (decano.role.nombre !== RoleType.DECANO) {
      throw new Error('Solo un decano puede aprobar planes');
    }

    // Verificar que el decano sea de la misma facultad que el docente
    if (plan.docente.schoolId !== decano.schoolId) {
      throw new Error('El decano no pertenece a la misma facultad del docente');
    }

    // Verificar que el plan esté en estado correcto
    if (plan.estado !== 'PendienteDecano') {
      throw new Error('El plan no está pendiente de aprobación del decano');
    }

    // Registrar la aprobación/rechazo
    const registro = this.aprobacionRepo.create({
      plan,
      nivel: 'Decano',
      aprobado,
      comentarios,
      aprobadoPor: decano,
    });
    await this.aprobacionRepo.save(registro);

    // Actualizar estado del plan
    if (aprobado) {
      plan.estado = 'Activo'; // Ahora el docente puede trabajar en él
    } else {
      plan.estado = 'RechazadoDecano'; // Vuelve al director
    }
    await this.planRepo.save(plan);

    // Registrar en auditoría
    await this.auditService.registrarAprobacionPlan(
      plan.id,
      plan.titulo,
      plan.estado,
      decano.id
    );

    // Enviar notificaciones por correo
    if (aprobado) {
      // Notificar al docente que su plan fue aprobado y está activo
      await this.notificationService.create({
        userId: plan.docente.id,
        tipo: NotificationType.PLAN_ACTIVO,
        asunto: 'Plan de Mejora Aprobado',
        mensaje: `Su plan de mejora "${plan.titulo}" ha sido aprobado por el decano y ahora está activo. Puede comenzar a trabajar en él.`,
        enviarEmail: true
      });
    } else {
      // Notificar al director que creó el plan que fue rechazado
      await this.notificationService.create({
        userId: plan.creadoPor.id,
        tipo: NotificationType.PLAN_RECHAZADO,
        asunto: 'Plan de Mejora Rechazado',
        mensaje: `El plan de mejora "${plan.titulo}" para el docente ${plan.docente.nombre} ${plan.docente.apellido} ha sido rechazado por el decano.${comentarios ? ` Comentarios: ${comentarios}` : ''}`,
        enviarEmail: true
      });
    }

    return await this.planRepo.findOne({
      where: { id },
      relations: ['docente', 'docente.school', 'creadoPor', 'aprobaciones', 'aprobaciones.aprobadoPor']
    }) as PlanMejora;
  }

  async reenviarPlanADecano(id: string, directorId: string): Promise<PlanMejora> {
    const plan = await this.planRepo.findOne({
      where: { id },
      relations: ['creadoPor', 'docente']
    });
    const director = await this.userRepo.findOne({
      where: { id: directorId },
      relations: ['role']
    });

    if (!plan) throw new Error('Plan no encontrado');
    if (!director) throw new Error('Director no encontrado');
    if (director.role.nombre !== RoleType.DIRECTOR) {
      throw new Error('Solo un director puede reenviar planes');
    }
    if (plan.creadoPor.id !== directorId) {
      throw new Error('Solo el director que creó el plan puede reenviarlo');
    }
    if (plan.estado !== 'RechazadoDecano') {
      throw new Error('Solo se pueden reenviar planes rechazados por el decano');
    }

    // Cambiar estado a PendienteDecano nuevamente
    plan.estado = 'PendienteDecano';
    await this.planRepo.save(plan);

    // Notificar al decano que hay un plan reenviado para revisión
    if (plan.docente.schoolId) {
      const decano = await this.userRepo.findOne({
        where: {
          schoolId: plan.docente.schoolId,
          role: { nombre: RoleType.DECANO }
        },
        relations: ['role']
      });

      if (decano) {
        await this.notificationService.create({
          userId: decano.id,
          tipo: NotificationType.PLAN_PENDIENTE,
          asunto: 'Plan de Mejora Reenviado para Revisión',
          mensaje: `El plan de mejora "${plan.titulo}" para el docente ${plan.docente.nombre} ${plan.docente.apellido} ha sido reenviado para su revisión.`,
          enviarEmail: true
        });
      }
    }

    return await this.planRepo.findOne({
      where: { id },
      relations: ['docente', 'docente.school', 'creadoPor', 'aprobaciones']
    }) as PlanMejora;
  }

  async aprobarPlan(id: string, aprobadoPorId: string, aprobado: boolean, comentarios?: string, finalizar?: boolean): Promise<void> {
    const plan = await this.planRepo.findOne({
      where: { id },
      relations: ['docente', 'creadoPor']
    });
    const usuario = await this.userRepo.findOne({ where: { id: aprobadoPorId }, relations: ['role'] });

    if (!plan || !usuario) throw new Error('Datos inválidos');

    // Si el plan ya fue aprobado (estado 'Aprobado'), el docente no puede volver a aprobar o rechazarlo.
    if (usuario.role.nombre === RoleType.DOCENTE && plan.estado === 'Aprobado') {
      throw new Error('No se puede modificar la aprobación: el plan ya fue aprobado');
    }

    const registro = this.aprobacionRepo.create({
      plan,
      nivel: usuario.role.nombre as RoleType,
      aprobado,
      comentarios,
      aprobadoPor: usuario,
    });
    await this.aprobacionRepo.save(registro);

    // Cambiar estado según el rol y la decisión
    if (usuario.role.nombre === RoleType.DOCENTE) {
      if (aprobado) {
        plan.estado = 'EnProgreso'; // Docente acepta y comienza a trabajar
        // Notificar al director que el docente aceptó el plan
        if (plan.creadoPor) {
          await this.notificationService.create({
            userId: plan.creadoPor.id,
            tipo: NotificationType.PLAN_ACTIVO,
            asunto: 'Plan de Mejora Aceptado por Docente',
            mensaje: `El docente ${plan.docente.nombre} ${plan.docente.apellido} ha aceptado el plan de mejora "${plan.titulo}" y comenzará a trabajar en él.`,
            enviarEmail: true
          });
        }
      } else {
        plan.estado = 'RechazadoDocente'; // Docente rechaza el plan
        // Notificar al director que el docente rechazó el plan
        if (plan.creadoPor) {
          await this.notificationService.create({
            userId: plan.creadoPor.id,
            tipo: NotificationType.PLAN_RECHAZADO,
            asunto: 'Plan de Mejora Rechazado por Docente',
            mensaje: `El docente ${plan.docente.nombre} ${plan.docente.apellido} ha rechazado el plan de mejora "${plan.titulo}".${comentarios ? ` Motivo: ${comentarios}` : ''}`,
            enviarEmail: true
          });
        }
      }
    } else if (usuario.role.nombre === RoleType.DIRECTOR) {
      if (aprobado) {
        // If director approves and requests finalization, mark as Completado
        if (finalizar) {
          plan.estado = 'Completado';
          // Notify docente that plan was completed by director
          if (plan.docente) {
            await this.notificationService.create({
              userId: plan.docente.id,
              tipo: NotificationType.PLAN_ACTIVO,
              asunto: 'Plan de Mejora Completado',
              mensaje: `El plan de mejora "${plan.titulo}" ha sido marcado como completado por el director.`,
              enviarEmail: true
            });
          }
        } else {
          plan.estado = 'Aprobado';
        }
      } else {
        plan.estado = 'Rechazado';
      }
    } else if (!aprobado) {
      plan.estado = 'Rechazado';
    }

    await this.planRepo.save(plan);

    // Registrar en auditoría
    await this.auditService.registrarAprobacionPlan(
      plan.id,
      plan.titulo,
      plan.estado,
      usuario.id
    );
  }

  async cerrarPlan(id: string): Promise<PlanMejora> {
    const plan = await this.planRepo.findOne({ where: { id } });
    if (!plan) throw new Error('Plan no encontrado');
    plan.estado = 'Cerrado';
    return await this.planRepo.save(plan);
  }

  async eliminarPlan(id: string, usuarioId?: string): Promise<void> {
    const plan = await this.planRepo.findOne({ where: { id }, relations: ['docente', 'creadoPor'] });
    if (!plan) throw new Error('Plan no encontrado');

    const titulo = plan.titulo;

    await this.planRepo.remove(plan);

    await this.auditService.registrarAccion({
      entidad: 'Plan',
      entidadId: id,
      accion: 'DELETE',
      descripcion: `Plan eliminado: ${titulo}`,
      entidadAfectada: titulo,
      usuarioId: usuarioId || (plan.creadoPor ? plan.creadoPor.id : ''),
    });
  }

  async actualizarPlan(id: string, data: {
    titulo?: string;
    descripcion?: string;
    incidenciaId?: string;
  }, actualizadorId?: string): Promise<PlanMejora> {
    const plan = await this.planRepo.findOne({
      where: { id },
      relations: ['docente', 'docente.school', 'creadoPor', 'incidencia']
    });

    if (!plan) throw new Error('Plan no encontrado');

    // Solo permitir actualizar si el plan no ha sido completado o cerrado
    if (plan.estado === 'Cerrado' || plan.estado === 'Completado') {
      throw new Error('No se puede actualizar un plan cerrado o completado');
    }

    // Actualizar campos
    if (data.titulo !== undefined) {
      plan.titulo = data.titulo;
    }
    if (data.descripcion !== undefined) {
      plan.descripcion = data.descripcion;
    }
    if (data.incidenciaId !== undefined) {
      if (data.incidenciaId) {
        const incidencia = await this.incidenciaRepo.findOne({ where: { id: data.incidenciaId } });
        if (!incidencia) throw new Error('Incidencia no encontrada');
        plan.incidencia = incidencia;
      } else {
        plan.incidencia = null;
      }
    }

    const updatedPlan = await this.planRepo.save(plan);

    // Si el plan estaba rechazado por el docente y lo actualiza un director, reenviar al Decano
    try {
      if (actualizadorId) {
        const actualizador = await this.userRepo.findOne({ where: { id: actualizadorId }, relations: ['role'] });
        if (actualizador && actualizador.role && actualizador.role.nombre === RoleType.DIRECTOR) {
          // Si antes de la actualización el estado era RechazadoDocente, pasar a PendienteDecano
          // For safety, re-fetch the plan to get the latest persisted state
          const latest = await this.planRepo.findOne({ where: { id }, relations: ['docente', 'docente.school', 'aprobaciones'] });
          if (latest && (latest.estado === 'RechazadoDocente' || latest.estado === 'RechazadoDecano')) {
            latest.estado = 'PendienteDecano';
            await this.planRepo.save(latest);

            // Notificar al decano de la facultad del docente
            if (latest.docente && latest.docente.schoolId) {
              const decano = await this.userRepo.findOne({
                where: {
                  schoolId: latest.docente.schoolId,
                  role: { nombre: RoleType.DECANO }
                },
                relations: ['role']
              });

              if (decano) {
                await this.notificationService.create({
                  userId: decano.id,
                  tipo: NotificationType.PLAN_PENDIENTE,
                  asunto: 'Plan de Mejora Pendiente de Aprobación',
                  mensaje: `El plan de mejora "${latest.titulo}" para el docente ${latest.docente.nombre} ${latest.docente.apellido} fue actualizado por el director y requiere su aprobación.`,
                  enviarEmail: true
                });
              }
            }
          }
        }
      }
    } catch (err) {
      // No queremos fallar la actualización por errores en notificaciones; registrar y continuar
      console.error('Error al reenviar plan al Decano tras actualización:', err);
    }
    // Registrar en auditoría
    await this.auditService.registrarAccion({
      entidad: 'Plan',
      entidadId: plan.id,
      accion: 'UPDATE',
      descripcion: `Plan actualizado: ${plan.titulo}`,
      entidadAfectada: plan.titulo,
      usuarioId: plan.creadoPor.id,
      datosNuevos: { titulo: plan.titulo, descripcion: plan.descripcion }
    });

    return updatedPlan;
  }
}
