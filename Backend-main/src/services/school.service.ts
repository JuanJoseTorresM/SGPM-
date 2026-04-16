import { AppDataSource } from '../database/data-source';
import { School } from '../entities/School';
import { User } from '../entities/User';
import { AuthService } from './auth.service';
import { Role, RoleType } from '../entities/Role';

export class SchoolService {
  private schoolRepo = AppDataSource.getRepository(School);
  private authService = new AuthService();

  /**
   * Retorna todas las escuelas / facultades registradas.
   */
  async getAllSchools(): Promise<any[]> {
    // Obtener todas las escuelas
    const schools = await this.schoolRepo.find({ order: { nombre: 'ASC' } });

    // Contar docentes activos por escuela en una sola consulta agrupada
    const rawCounts = await AppDataSource.getRepository('users')
      .createQueryBuilder('user')
      .select('user.school_id', 'schoolId')
      .addSelect('COUNT(user.id)', 'cantidad')
      .leftJoin('roles', 'role', 'role.id = user.role_id')
      .where('role.nombre = :docente', { docente: 'Docente' })
      .andWhere('user.activo = true')
      .groupBy('user.school_id')
      .getRawMany();

    const countsMap: Record<string, number> = {};
    rawCounts.forEach((r: any) => {
      if (r.schoolId) countsMap[r.schoolId] = parseInt(r.cantidad, 10);
    });

    return schools.map(school => ({
      id: school.id,
      nombre: school.nombre,
      direccion: school.direccion,
      decano: school.decano || null,
      emailDecano: school.emailDecano || null,
      departamentos: school.departamentos || [],
      cantidadDocentes: countsMap[school.id] || 0
    }));
  }

  /**
   * Retorna una escuela por ID (con sus usuarios opcionalmente).
   */
  async getSchoolById(id: string, includeUsers = false): Promise<School | null> {
    if (includeUsers) {
      return this.schoolRepo.findOne({
        where: { id },
        relations: ['users', 'users.role'],
      });
    }

    return this.schoolRepo.findOne({ where: { id } });
  }

  /**
   * Crea una nueva escuela / facultad.
   */
  async createSchool(nombre: string, decano?: string, emailDecano?: string, departamentos?: string[]): Promise<School> {
    // Verificar si ya existe una escuela con ese nombre
    const existente = await this.schoolRepo.findOne({
      where: { nombre }
    });

    if (existente) {
      throw new Error('Ya existe una facultad con ese nombre');
    }

    const school = this.schoolRepo.create({
      nombre,
      direccion: 'Sin dirección', // Dirección por defecto
      decano: decano || null,
      emailDecano: emailDecano || null,
      departamentos: departamentos || []
    });
    return this.schoolRepo.save(school);
  }

  /**
   * Actualiza una escuela / facultad.
   */
  async updateSchool(id: string, nombre: string, decano?: string, emailDecano?: string, departamentos?: string[]): Promise<School> {
    const school = await this.getSchoolById(id);
    if (!school) {
      throw new Error('Facultad no encontrada');
    }

    school.nombre = nombre;
    if (decano !== undefined) {
      school.decano = decano || null;
    }
    if (emailDecano !== undefined) {
      school.emailDecano = emailDecano || null;
    }
    if (departamentos !== undefined) {
      school.departamentos = departamentos;
    }
    return this.schoolRepo.save(school);
  }

  /**
   * Elimina una escuela / facultad.
   */
  async deleteSchool(id: string): Promise<void> {
    const school = await this.getSchoolById(id, true);
    if (!school) {
      throw new Error('Facultad no encontrada');
    }
    // Intentar eliminar primero al usuario Decano (si existe) para permitir eliminar la facultad
    try {
      const userRepo = AppDataSource.getRepository(User);
      const users = await userRepo.find({ where: { schoolId: id }, relations: ['role'] });
      const decanoUser = users.find(u => u.role && u.role.nombre === RoleType.DECANO);

      if (decanoUser) {
        try {
          await this.authService.deleteUser(decanoUser.id);
        } catch (err) {
          console.error('Error al eliminar usuario Decano antes de borrar la facultad:', err);
          // No bloqueamos la eliminación de la facultad por este fallo
        }
      }

      // Verificar si aún existen usuarios activos asociados (después de intentar eliminar al decano)
      const rawActiveCount: any = await AppDataSource.getRepository('users')
        .createQueryBuilder('user')
        .select('COUNT(user.id)', 'count')
        .where('user.school_id = :id', { id })
        .andWhere('user.activo = true')
        .getRawOne();

      const activeCount = parseInt(rawActiveCount?.count || '0', 10);
      if (activeCount > 0) {
        // Obtener información de los usuarios que bloquean la eliminación para dar feedback
        const blockingUsers = await AppDataSource.getRepository('users')
          .createQueryBuilder('u')
          .select(['u.email', 'u.activo', 'r.nombre as role'])
          .leftJoin('roles', 'r', 'r.id = u.role_id')
          .where('u.school_id = :id', { id })
          .andWhere('u.activo = true')
          .getRawMany();

        const list = blockingUsers.map((b: any) => `${b.u_email} (${b.role})`).join(', ');
        throw new Error(`No se puede eliminar una facultad con usuarios activos asociados: ${list}`);
      }

      // Si no hay usuarios activos, proceder a eliminar la facultad
      await this.schoolRepo.remove(school);
    } catch (err) {
      // Re-lanzar errores para que el controlador los maneje
      throw err;
    }
  }
}
