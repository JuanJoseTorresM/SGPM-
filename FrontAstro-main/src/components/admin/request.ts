// Base API URL
const API_BASE_URL = "http://localhost:3000/api";

// Types
export interface AdminStats {
  totalDocentes: number;
  planesActivos: number;
  planesPendientes: number;
  planesCompletados: number;
  totalFacultades: number;
}

export interface Usuario {
  id: string;
  nombre: string;
  apellido: string;
  email: string;
  role: string | { nombre: string };
  activo?: boolean;
  school?: {
    id: string;
    nombre: string;
  };
}

export interface Facultad {
  id: string;
  nombre: string;
  decano?: string | null;
  emailDecano?: string | null;
  cantidadDocentes?: number;
  departamentos?: string[];
}

export interface Plan {
  id: string;
  titulo: string;
  descripcion: string;
  estado: string;
  fechaCreacion: string;
  docente: {
    id: string;
    nombre: string;
    apellido: string;
    email: string;
  };
}
// Opcional: campos de fecha de finalización que pueden venir del backend
export interface PlanWithFecha extends Plan {
  fechaFin?: string;
  fechaFinalizacion?: string;
}

export interface ReporteData {
  id: string;
  titulo: string;
  tipo: 'general' | 'facultad' | 'docente' | 'planes';
  fechaGeneracion: string;
  estado: 'generado';
  descripcion: string;
  registros: number;
  datos?: any;
}

// Fetch admin statistics
export async function fetchAdminStats(token: string): Promise<AdminStats> {
  const response = await fetch(`${API_BASE_URL}/director/counts`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Error ${response.status}: ${response.statusText}`);
  }

  const result = await response.json();

  const totalPlanes = result.planes || 0;
  const planesCompletados = result.planesPorEscuela?.reduce((acc: number, e: any) => acc + e.planesCompletados, 0) || 0;
  const planesActivos = totalPlanes - planesCompletados;

  return {
    totalDocentes: result.docentes || 0,
    planesActivos: planesActivos,
    planesPendientes: planesActivos, // Por ahora usamos el mismo valor
    planesCompletados: planesCompletados,
    totalFacultades: result.schools || 0,
  };
}

// Fetch all users (todos los roles)
export async function fetchUsuarios(token: string): Promise<Usuario[]> {
  const response = await fetch(`${API_BASE_URL}/auth/users?includeInactive=true`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Error ${response.status}: ${response.statusText}`);
  }

  const result = await response.json();
  return result.users || [];
}

// Fetch all facultades
export async function fetchFacultades(token: string): Promise<Facultad[]> {
  const response = await fetch(`${API_BASE_URL}/schools`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Error ${response.status}: ${response.statusText}`);
  }

  const result = await response.json();
  return result.schools || [];
}

// Create new user (docente)
export async function crearUsuario(token: string, data: {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  schoolId: string;
  role?: string;
}): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      ...data,
      sendWelcomeEmail: true // Enviar email con contraseña temporal
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || `Error ${response.status}: ${response.statusText}`);
  }
}

// Update user
export async function actualizarUsuario(token: string, id: string, data: {
  nombre?: string;
  apellido?: string;
  email?: string;
  role?: string;
  schoolId?: string;
  activo?: boolean;
}): Promise<Usuario> {
  const response = await fetch(`${API_BASE_URL}/auth/users/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || `Error ${response.status}: ${response.statusText}`);
  }

  const result = await response.json();
  return result.user;
}

// Deactivate user
export async function desactivarUsuario(token: string, id: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/users/${id}/deactivate`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || `Error ${response.status}: ${response.statusText}`);
  }
}

// Activate user
export async function activarUsuario(token: string, id: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/users/${id}/activate`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || `Error ${response.status}: ${response.statusText}`);
  }
}

// Delete user permanently
export async function eliminarUsuario(token: string, id: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/users/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || `Error ${response.status}: ${response.statusText}`);
  }
}

// Change password
export async function cambiarContrasena(token: string, data: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || `Error ${response.status}: ${response.statusText}`);
  }

  return await response.json();
}

// Create new facultad
export async function crearFacultad(token: string, data: {
  nombre: string;
  decano?: string;
  emailDecano?: string;
  departamentos?: string[];
}): Promise<Facultad> {
  const response = await fetch(`${API_BASE_URL}/schools`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || `Error ${response.status}: ${response.statusText}`);
  }

  return await response.json();
}

// Update facultad
export async function actualizarFacultad(token: string, id: string, data: {
  nombre: string;
  decano?: string;
  emailDecano?: string;
  departamentos?: string[];
}): Promise<Facultad> {
  const response = await fetch(`${API_BASE_URL}/schools/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || `Error ${response.status}: ${response.statusText}`);
  }

  const result = await response.json();
  return result.school || result;
}

// Delete facultad
export async function eliminarFacultad(token: string, id: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/schools/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || `Error ${response.status}: ${response.statusText}`);
  }
}

// Fetch all plans
export async function fetchPlanes(token: string): Promise<Plan[]> {
  const response = await fetch(`${API_BASE_URL}/plans/all`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Error ${response.status}: ${response.statusText}`);
  }

  const result = await response.json();
  return result.planes || [];
}

// Generate report based on type
export async function generarReporte(
  token: string,
  tipo: 'general' | 'facultad' | 'docente' | 'planes',
  fechaInicio?: string,
  fechaFin?: string
): Promise<ReporteData> {
  // Obtener datos según el tipo de reporte
  let datos: any;
  let titulo: string;
  let descripcion: string;
  let registros: number;

  switch (tipo) {
    case 'general':
      const stats = await fetchAdminStats(token);
      datos = stats;
      titulo = 'Reporte General del Sistema';
      descripcion = 'Estadísticas completas del sistema SGPM';
      registros = stats.totalDocentes + stats.totalFacultades;
      break;

    case 'facultad':
        const facultades = await fetchFacultades(token);
        const allPlanes = await fetchPlanes(token);

        // Agrupar planes por facultad
        const datosPorFacultad = facultades.map((fac: any) => {
          const planesFac = allPlanes.filter((p: any) => {
            // plan.docente may be nested with school or schoolId
            const schoolId = p.docente?.school?.id || p.docente?.schoolId || p.docente?.school_id || null;
            return schoolId === fac.id;
          }).map((p: any) => ({
            id: p.id,
            titulo: p.titulo,
            descripcion: p.descripcion || '',
            estado: p.estado,
            fechaFin: p.fechaFin || p.fechaFinalizacion || p.fechaCreacion || p.createdAt || '',
            docente: p.docente ? { id: p.docente.id, nombre: p.docente.nombre, apellido: p.docente.apellido, email: p.docente.email } : null
          }));

          return {
            id: fac.id,
            nombre: fac.nombre,
            totalPlanes: planesFac.length,
            planes: planesFac
          };
        });

        datos = datosPorFacultad;
        titulo = 'Rendimiento por Facultades';
        descripcion = 'Análisis comparativo entre facultades con detalle de planes y docentes';
        registros = datosPorFacultad.reduce((acc: number, f: any) => acc + (f.totalPlanes || 0), 0);
      break;

    case 'docente':
      const docentes = await fetchUsuarios(token);
      const allPlanesForDoc = await fetchPlanes(token);

      // Calculate per-docente stats: completed, inProcess, overdue
      const hoy = new Date();

      const datosDocentes = docentes.map((d: any) => {
        const planesDoc = allPlanesForDoc.filter((p: any) => p.docente && (p.docente.id === d.id || p.docente?.id === d.id));

        let completados = 0;
        let enProceso = 0;
        let vencidos = 0;

        planesDoc.forEach((p: any) => {
          const estado = (p.estado || '').toString();
          if (estado === 'Completado' || estado === 'Cerrado') completados += 1;
          else if (estado === 'Activo' || estado === 'EnProgreso' || estado === 'EnEjecucion') enProceso += 1;
          // check vencidos: any accion with fechaObjetivo < hoy and not completada
          const acciones = Array.isArray(p.acciones) ? p.acciones : (p.plan_acciones || []);
          const tieneVencida = acciones.some((a: any) => {
            const fecha = a.fechaObjetivo ? new Date(a.fechaObjetivo) : null;
            const estadoAcc = a.estado || a.estadoAccion || '';
            return fecha && fecha < hoy && estadoAcc !== 'Completada' && estadoAcc !== 'completada';
          });
          if (tieneVencida) vencidos += 1;
        });

        return {
          id: d.id,
          nombre: d.nombre,
          apellido: d.apellido,
          email: d.email,
          totalPlanes: planesDoc.length,
          completados,
          enProceso,
          vencidos
        };
      });

      datos = datosDocentes;
      titulo = 'Actividad Docente';
      descripcion = 'Participación y cumplimiento docente con conteos de planes';
      registros = datosDocentes.length;
      break;

    case 'planes':
      const planes = await fetchPlanes(token);
      datos = planes;
      titulo = 'Estado de Planes de Mejoramiento';
      descripcion = 'Seguimiento detallado de todos los planes';
      registros = planes.length;
      break;

    default:
      throw new Error('Tipo de reporte no válido');
  }

  return {
    id: `${tipo}-${Date.now()}`,
    titulo,
    tipo,
    fechaGeneracion: new Date().toISOString().split('T')[0],
    estado: 'generado',
    descripcion,
    registros,
    datos
  };
}

// Fetch historical reports (simulated - returns generated reports)
export async function fetchReportes(token: string): Promise<ReporteData[]> {
  // Como no hay endpoint de reportes guardados, devolvemos reportes generados en tiempo real
  try {
    const [general, facultades, docentes, planes] = await Promise.all([
      generarReporte(token, 'general'),
      generarReporte(token, 'facultad'),
      generarReporte(token, 'docente'),
      generarReporte(token, 'planes')
    ]);

    return [general, facultades, docentes, planes];
  } catch (error) {
    console.error('Error fetching reportes:', error);
    return [];
  }
}

