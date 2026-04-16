import { z } from 'zod';

export const crearAccionSchema = z.object({
  planId: z
    .string({ message: 'El ID del plan es obligatorio' })
    .uuid('ID de plan inválido'),
  descripcion: z
    .string({ message: 'La descripción es obligatoria' })
    .min(5, 'La descripción debe tener al menos 5 caracteres'),
  fechaObjetivo: z
    .string()
    .datetime('Formato de fecha inválido')
    .refine((s) => {
      try {
        const d = new Date(s);
        const today = new Date();
        today.setHours(0,0,0,0);
        return !isNaN(d.getTime()) && d >= today;
      } catch {
        return false;
      }
    }, { message: 'La fecha objetivo debe ser igual o posterior a la fecha actual' }),
});

export const actualizarAccionSchema = z.object({
  descripcion: z
    .string({ message: 'La descripción es obligatoria' })
    .min(5, 'La descripción debe tener al menos 5 caracteres'),
  fechaObjetivo: z
    .string()
    .datetime('Formato de fecha inválido')
    .refine((s) => {
      try {
        const d = new Date(s);
        const today = new Date();
        today.setHours(0,0,0,0);
        return !isNaN(d.getTime()) && d >= today;
      } catch {
        return false;
      }
    }, { message: 'La fecha objetivo debe ser igual o posterior a la fecha actual' }),
});

export const actualizarEstadoAccionSchema = z.object({
  estado: z.enum(['Pendiente', 'EnProgreso', 'Completada'], {
    message: 'El estado debe ser Pendiente, EnProgreso o Completada',
  }),
});

export type CrearAccionInput = z.infer<typeof crearAccionSchema>;
export type ActualizarEstadoAccionInput = z.infer<typeof actualizarEstadoAccionSchema>;