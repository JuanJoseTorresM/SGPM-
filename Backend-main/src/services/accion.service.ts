import { AppDataSource } from '../database/data-source';
import { PlanAccion } from '../entities/PlanAccion';
import { PlanMejora } from '../entities/PlanMejora';

export class AccionService {
  private repo = AppDataSource.getRepository(PlanAccion);
  private planRepo = AppDataSource.getRepository(PlanMejora);

  async crearAccion(planId: string, descripcion: string, fechaObjetivo?: Date): Promise<PlanAccion> {
    console.log('AccionService.crearAccion called with:', { planId, descripcion, fechaObjetivo });
    const plan = await this.planRepo.findOne({ where: { id: planId } });
    if (!plan) throw new Error('Plan no encontrado');

    // Aceptar fecha como string ISO o Date; convertir a Date si es necesario
    let fecha: Date | undefined = undefined;
    if (fechaObjetivo) {
      if (typeof (fechaObjetivo as any) === 'string') {
        const parsed = new Date(fechaObjetivo as unknown as string);
        if (!isNaN(parsed.getTime())) {
          fecha = parsed;
        } else {
          // invalid date string -> ignore fechaObjetivo
          fecha = undefined;
        }
      } else if (fechaObjetivo instanceof Date) {
        fecha = fechaObjetivo as Date;
      }
    }

    const accion = this.repo.create({ descripcion, plan, fechaObjetivo: fecha });
    try {
      const saved = await this.repo.save(accion);
      console.log('Accion saved:', { id: saved.id, planId: plan.id, fechaObjetivo: saved.fechaObjetivo });
      return saved;
    } catch (err: any) {
      console.error('Error saving Accion to DB:', err?.message ?? err);
      throw new Error('Error al guardar la acción en la base de datos');
    }
  }

  async actualizarEstado(id: string, estado: string): Promise<PlanAccion> {
    const accion = await this.repo.findOne({ where: { id } });
    if (!accion) throw new Error('Acción no encontrada');
    accion.estado = estado;
    return await this.repo.save(accion);
  }

  async actualizarAccion(id: string, descripcion?: string, fechaObjetivo?: Date): Promise<PlanAccion> {
    const accion = await this.repo.findOne({ where: { id } });
    if (!accion) throw new Error('Acción no encontrada');
    if (descripcion !== undefined) accion.descripcion = descripcion;
    if (fechaObjetivo !== undefined) accion.fechaObjetivo = fechaObjetivo;
    return await this.repo.save(accion);
  }

  async eliminarAccion(id: string): Promise<void> {
    const accion = await this.repo.findOne({ where: { id } });
    if (!accion) throw new Error('Acción no encontrada');
    await this.repo.remove(accion);
  }

  async obtenerPorPlan(planId: string): Promise<PlanAccion[]> {
    return this.repo.find({ where: { plan: { id: planId } }, relations: ['evidencias'] });
  }
}
