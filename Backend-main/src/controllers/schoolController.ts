import { Request, Response } from 'express';
import { SchoolService } from '../services/school.service';
import { DirectorService } from '../services/director.service';
import { AuthService } from '../services/auth.service';
import { AppDataSource } from '../database/data-source';
import { Role, RoleType } from '../entities/Role';

const schoolService = new SchoolService();
const directorService = new DirectorService();
const authService = new AuthService();

export class SchoolController {
  /**
   * GET /schools
   * Lista todas las facultades.
   */
  static async getAllSchools(req: Request, res: Response): Promise<void> {
    try {
      const schools = await schoolService.getAllSchools();
      res.json({ schools });
    } catch (error) {
      res.status(500).json({ error: 'Error al obtener las escuelas' });
    }
  }

  /**
   * GET /schools/:id
   * Retorna una facultad con sus usuarios.
   */
  static async getSchoolById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      const school = await schoolService.getSchoolById(id, true);

      if (!school) {
        res.status(404).json({ error: 'Escuela no encontrada' });
        return;
      }

      res.json(school);
    } catch (error) {
      res.status(500).json({ error: 'Error al obtener la escuela' });
    }
  }

  /**
   * POST /schools
   * Crea una nueva facultad.
   */
  static async createSchool(req: Request, res: Response): Promise<void> {
    try {
      const { nombre, decano, emailDecano, departamentos } = req.body;

      if (!nombre || nombre.trim() === '') {
        res.status(400).json({ error: 'El nombre de la facultad es requerido' });
        return;
      }

      const school = await schoolService.createSchool(
        nombre.trim(),
        decano?.trim(),
        emailDecano?.trim(),
        Array.isArray(departamentos) ? departamentos.filter(d => d && d.trim() !== '') : []
      );

      // Si se proporcionó decano y email, intentar crear el usuario del Decano y enviar email
      let decanoCreado = false;
      try {
        if (decano && emailDecano) {
          // Separar nombre y apellido (primer token = nombre, resto = apellido)
          const partes = decano.trim().split(/\s+/);
          const nombreDecano = partes.shift() || '';
          const apellidoDecano = partes.join(' ') || '';

          // Buscar rol Decano
          const roleRepo = AppDataSource.getRepository(Role);
          const decanoRole = await roleRepo.findOne({ where: { nombre: RoleType.DECANO } });

          if (decanoRole) {
            // Generar contraseña temporal
            const tempPassword = 'D!' + Math.random().toString(36).slice(-8);

            // Crear usuario mediante AuthService para reutilizar lógica y envío de email
            await authService.register(
              {
                email: emailDecano.trim(),
                password: tempPassword,
                nombre: nombreDecano,
                apellido: apellidoDecano,
                roleId: decanoRole.id,
                schoolId: school.id
              } as any,
              true,
              (req as any).user?.userId
            );
            decanoCreado = true;
          } else {
            console.warn('Rol Decano no encontrado. Usuario no creado.');
          }
        }
      } catch (err) {
        console.error('Error creando usuario Decano o enviando email:', err);
        // No bloquear la creación de la facultad por fallos en el usuario/email
      }

      res.status(201).json({
        message: 'Facultad creada exitosamente',
        id: school.id,
        nombre: school.nombre,
        direccion: school.direccion,
        decano: school.decano,
        emailDecano: school.emailDecano,
        departamentos: school.departamentos || [],
        cantidadDocentes: 0,
        decanoCreado
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Error al crear la escuela' });
    }
  }

  /**
   * PUT /schools/:id
   * Actualiza una facultad.
   */
  static async updateSchool(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      const { nombre, decano, emailDecano, departamentos } = req.body;

      if (!nombre || nombre.trim() === '') {
        res.status(400).json({ error: 'El nombre de la facultad es requerido' });
        return;
      }

      const school = await schoolService.updateSchool(
        id,
        nombre.trim(),
        decano?.trim(),
        emailDecano?.trim(),
        Array.isArray(departamentos) ? departamentos.filter(d => d && d.trim() !== '') : undefined
      );
      res.json({
        message: 'Facultad actualizada exitosamente',
        school
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Error al actualizar la escuela' });
    }
  }

  /**
   * DELETE /schools/:id
   * Elimina una facultad.
   */
  static async deleteSchool(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      await schoolService.deleteSchool(id);
      res.json({ message: 'Facultad eliminada exitosamente' });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Error al eliminar la escuela' });
    }
  }

  /**
   * GET /schools/planes
   * Retorna cantidad de planes por facultad (incluye las que tienen 0).
   */
  static async getPlanesPorEscuela(req: Request, res: Response): Promise<void> {
    try {
      const data = await directorService.getCounts();
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: 'Error al contar planes por escuela' });
    }
  }
}
