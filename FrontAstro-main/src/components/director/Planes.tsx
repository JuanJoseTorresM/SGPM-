import { useEffect, useMemo, useState } from "react"
import { FileText, Plus, Save, X, ListTodo, Eye, Edit3, Trash2 } from 'lucide-react';
import { logoutUser } from "../../lib/auth";
import { Header } from '../Header';
import GlassCard from '../common/GlassCard';
import { fetchDocentes, createPlan, fetchAllPlans, fetchPlanById, fetchIncidencias, fetchAprobacionesByPlan, aprobarPlan, devolverPlanADocente, fetchAccionesByPlan, updateAccion, deleteAccion, type Docente, type Plan } from "./request";
import { obtenerEvidenciasPorAccion, type Evidencia } from "../../lib/evidencia.service";
import { API_CONFIG } from "../../lib/api.config";
import { toast } from "@pheralb/toast";

interface User {
  id: string
  email: string
  nombre: string
  apellido: string
  facultad: string
  role: 'Director' | 'Docente' | 'Decano' | 'Administrador'
}

const NAV_ITEMS = {
  Director: ['Dashboard', 'Asignar Planes', 'Seguimiento', 'Métricas', 'Estrategia'],
  Docente: ['Dashboard', 'Mis Planes', 'Evidencias'],
  Decano: ['Dashboard', 'Revisar Planes', 'Docentes', 'Reportes'],
  Administrador: ['Dashboard', 'Usuarios', 'Facultades', 'Reportes'],
};

interface AccionTemp {
  id: string;
  descripcion: string;
  fechaObjetivo: string;
}

interface Incidencia {
  id: string;
  descripcion: string;
  estado: string;
  createdAt?: string;
}

// Lista fija de incidencias solicitada por el cliente
const PRESET_INCIDENCIAS: Incidencia[] = [
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000001', descripcion: '1. No hizo autoevaluación', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000002', descripcion: '2. ≤ 4 Heteroevaluación; Evaluación cualitativa comentarios', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000003', descripcion: '3. ≤ 4 Heteroevaluación general', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000004', descripcion: '4. ≤ 4 Heteroevaluación por espacio académico', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000005', descripcion: '5. Evaluación Cualitativa (comentarios)', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000006', descripcion: '6. ≤ 4 Coevaluación', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000007', descripcion: '7. ≤ 4 Autoevaluación', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000008', descripcion: '8. No cumple 40106 LÍDER DE CURRÍCULO', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000009', descripcion: '9. Parcial 40106 LÍDER DE CURRÍCULO', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000000a', descripcion: '10. No cumple 40420 DOCENTE LÍDER DEL PROGRAMA DE DESARROLLO INTEGRAL ESTUDIANTIL', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000000b', descripcion: '11. Parcial 40420 DOCENTE LÍDER DEL PROGRAMA DE DESARROLLO INTEGRAL ESTUDIANTIL', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000000c', descripcion: '12. No cumple 40405 DOCENTE DE ACOMPAÑAMIENTO ESTUDIANTIL UDIES', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000000d', descripcion: '13. Parcial 40405 DOCENTE DE ACOMPAÑAMIENTO ESTUDIANTIL UDIES', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000000e', descripcion: '14. No cumple 43401 DOCENTE DE TUTORÍA ESPECIALIZADA', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000000f', descripcion: '15. Parcial 43401 DOCENTE DE TUTORÍA ESPECIALIZADA', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000010', descripcion: '16. No cumple 40206 CLASES ESPEJO Y/O EVENTOS ACADÉMICOS VIRTUALES', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000011', descripcion: '17. Parcial 40206 CLASES ESPEJO Y/O EVENTOS ACADÉMICOS VIRTUALES', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000012', descripcion: '18. No cumple 20506 PROGRAMAS DE VOLUNTARIADOS', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000013', descripcion: '19. Parcial 20506 PROGRAMAS DE VOLUNTARIADOS', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000014', descripcion: '20. No cumple 20225 EDUCACIÓN CONTINUA (SUMMA)', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000015', descripcion: '21. Parcial 20225 EDUCACIÓN CONTINUA (SUMMA)', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000016', descripcion: '22. No cumple 20220 LÍDER DE GESTIÓN DE RESPONSABILIDAD SOCIAL', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000017', descripcion: '23. Parcial 20220 LÍDER DE GESTIÓN DE RESPONSABILIDAD SOCIAL', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000018', descripcion: '24. No cumple 20148 PROYECTOS EXTERNOS', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000019', descripcion: '25. Parcial 20148 PROYECTOS EXTERNOS', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000001a', descripcion: '26. No cumple 20502 GESTIÓN DE LOS EGRESADOS', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000001b', descripcion: '27. Parcial 20502 GESTIÓN DE LOS EGRESADOS', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000001c', descripcion: '28. No cumple 20231 DOCENTE AGENTE DE CAMBIO DIRECCIÓN EVANGELIZACIÓN Y CULTURA', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000001d', descripcion: '29. Parcial 20231 DOCENTE AGENTE DE CAMBIO DIRECCIÓN EVANGELIZACIÓN Y CULTURA', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000001e', descripcion: '30. No cumple 20223 DIRECCIÓN Y/O ASESORÍA EN LAS OPCIONES DE GRADO', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000001f', descripcion: '31. Parcial 20223 DIRECCIÓN Y/O ASESORÍA EN LAS OPCIONES DE GRADO', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000020', descripcion: '32. No cumple 10384 DOCENTE COORDINADOR DE INVESTIGACIÓN', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000021', descripcion: '33. Parcial 10384 DOCENTE COORDINADOR DE INVESTIGACIÓN', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000022', descripcion: '34. No cumple 10336 DESARROLLO PROYECTOS DE INVESTIGACIÓN', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000023', descripcion: '35. Parcial 10336 DESARROLLO PROYECTOS DE INVESTIGACIÓN', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000024', descripcion: '36. No cumple 10364 FORMACIÓN EN CAPACIDADES CTeI', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000025', descripcion: '37. Parcial 10364 FORMACIÓN EN CAPACIDADES CTeI', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000026', descripcion: '38. No cumple 10222 PAR EVALUADOR Y FORMULADOR DE PROYECTOS EXTERNOS', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000027', descripcion: '39. Parcial 10222 PAR EVALUADOR Y FORMULADOR DE PROYECTOS EXTERNOS', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000028', descripcion: '40. No cumple 10334 DOCENTE COEDITOR O ASISTENTE DE REVISTAS CIENTÍFICAS', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000029', descripcion: '41. Parcial 10334 DOCENTE COEDITOR O ASISTENTE DE REVISTAS CIENTÍFICAS', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000002a', descripcion: '42. No cumple 13315 DOCENTE EDITOR DE REVISTAS DE DIVULGACIÓN', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000002b', descripcion: '43. Parcial 13315 DOCENTE EDITOR DE REVISTAS DE DIVULGACIÓN', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000002c', descripcion: '44. No cumple 10318 LÍDERES GRUPOS DE INVESTIGACIÓN', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000002d', descripcion: '45. Parcial 10318 LÍDERES GRUPOS DE INVESTIGACIÓN', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000002e', descripcion: '46. No cumple 10368 TUNJA HUB DE INNOVACIÓN E INVESTIGACIÓN', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000002f', descripcion: '47. Parcial 10368 TUNJA HUB DE INNOVACIÓN E INVESTIGACIÓN', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000030', descripcion: '48. No cumple 10311 COMITÉ EDITORIAL DE DIVISIÓN / INSTITUTO DE LENGUAS', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000031', descripcion: '49. Parcial 10311 COMITÉ EDITORIAL DE DIVISIÓN / INSTITUTO DE LENGUAS', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000032', descripcion: '50. No cumple 40107 ASESORÍA EN INTEGRACIÓN DE AMBIENTES VIRTUALES DE APRENDIZAJE', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000033', descripcion: '51. Parcial 40107 ASESORÍA EN INTEGRACIÓN DE AMBIENTES VIRTUALES DE APRENDIZAJE', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000034', descripcion: '52. No cumple 40222 DISEÑO DE CURSOS E-LEARNING', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000035', descripcion: '53. Parcial 40222 DISEÑO DE CURSOS E-LEARNING', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000036', descripcion: '54. No cumple 40223 EXPERTO TEMÁTICO CREACIÓN MÓDULOS VIRTUALES', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000037', descripcion: '55. Parcial 40223 EXPERTO TEMÁTICO CREACIÓN MÓDULOS VIRTUALES', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000038', descripcion: '56. No cumple 30411 LÍDER COMITÉ ASEGURAMIENTO DE LA CALIDAD UNIVERSITARIA', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000039', descripcion: '57. Parcial 30411 LÍDER COMITÉ ASEGURAMIENTO DE LA CALIDAD UNIVERSITARIA', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000003a', descripcion: '58. No cumple 30106-30107 FORMACIÓN DOCENTE EN LENGUA EXTRANJERA', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000003b', descripcion: '59. Parcial 30106-30107 FORMACIÓN DOCENTE EN LENGUA EXTRANJERA', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000003c', descripcion: '60. No cumple 30411 LÍDER COMITÉ ASEGURAMIENTO DE LA CALIDAD – FACULTAD/DEPARTAMENTO/INSTITUTO DE LENGUAS', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000003d', descripcion: '61. Parcial 30411 LÍDER COMITÉ ASEGURAMIENTO DE LA CALIDAD – FACULTAD/DEPARTAMENTO/INSTITUTO DE LENGUAS', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000003e', descripcion: '62. Formación académica (sin título de maestría)', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-00000000003f', descripcion: '63. Otros por solicitud decanatura', estado: 'Sistema' },
  { id: 'a3c1f2e4-1a2b-4c3d-8e9f-000000000040', descripcion: '64. Otros', estado: 'Sistema' },
];

export default function Planes() {
  const [user, setUser] = useState<User | null>(null);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [mostrarVerModal, setMostrarVerModal] = useState(false);
  const [planSeleccionado, setPlanSeleccionado] = useState<Plan | null>(null);
  const [aprobacionesPlan, setAprobacionesPlan] = useState<any[]>([]);
  const [evidenciasModalOpen, setEvidenciasModalOpen] = useState(false);
  const [evidenciasList, setEvidenciasList] = useState<Record<string, Evidencia[]>>({});
  const [evidenciasLoading, setEvidenciasLoading] = useState(false);
  const [aprobacionComentario, setAprobacionComentario] = useState('');
  const [isAprobando, setIsAprobando] = useState(false);
  const [editandoPlanId, setEditandoPlanId] = useState<string | null>(null);
  const [docentes, setDocentes] = useState<Docente[]>([]);
  const [planes, setPlanes] = useState<Plan[]>([]);
  const [incidencias, setIncidencias] = useState<Incidencia[]>([]);
  // If a planId is provided in the URL, open its detail modal on load
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const planId = params.get('planId');
      const token = localStorage.getItem('token');
      if (planId && token) {
        // Fetch plan and open modal
        fetchPlanById(token, planId)
          .then((resp) => {
            if (resp) {
              const p = (resp as any).plan ? (resp as any).plan : resp as any;
              const normalized: any = {
                ...p,
                acciones: p.acciones || p.plan_acciones || p.actions || [],
                incidencia: p.incidencia || p.incidencia_id || p.incidenciaId || p.incidencias?.[0] || null,
                createdAt: p.createdAt || p.created_at || p.fechaCreacion || p.created
              };
              setEditandoPlanId(null);
              setPlanSeleccionado(normalized as any);
              setMostrarVerModal(true);
            }
          })
          .catch(err => console.warn('No se pudo abrir plan desde query:', err));
        // Also fetch aprobaciones for this plan so modal shows Docente/Decano responses
        fetchAprobacionesByPlan(token, planId)
          .then(res => {
            const arr = Array.isArray(res) ? res : ((res as any)?.aprobaciones || []);
            setAprobacionesPlan(arr);
          })
          .catch(err => {
            console.warn('No se pudieron cargar aprobaciones del plan desde query:', err);
            setAprobacionesPlan([]);
          });
      }
    } catch (e) {
      // ignore
    }
  }, []);
  const [selectedIncidencia, setSelectedIncidencia] = useState<Incidencia | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    docenteId: '',
    titulo: '',
    descripcion: '',
    incidenciaId: ''
  });

  async function descargarEvidencia(id: string, nombreArchivo?: string) {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error({ text: 'No autenticado' });
        return;
      }

      const res = await fetch(`${API_CONFIG.baseURL}/evidencias/download/${id}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!res.ok) {
        const json = await res.json().catch(() => null);
        toast.error(json?.error || 'Error al descargar el archivo');
        return;
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = nombreArchivo || 'evidencia';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      toast.error(err?.message || 'Error al descargar');
    }
  }
  const [acciones, setAcciones] = useState<AccionTemp[]>([]);
  const [nuevaAccion, setNuevaAccion] = useState({
    descripcion: '',
    fechaObjetivo: ''
  });
  const [editingAccionId, setEditingAccionId] = useState<string | null>(null);
  const [editAccion, setEditAccion] = useState({ descripcion: '', fechaObjetivo: '' });
  

  const navItems = user ? NAV_ITEMS[user.role] || [] : [];
  const [mostrarReporteModal, setMostrarReporteModal] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('user');
      if (stored) setUser(JSON.parse(stored));
    } catch (e) {
      console.warn('Failed to parse user', e)
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    Promise.all([
      fetchDocentes(token),
      fetchAllPlans(token),
      fetch('http://localhost:3000/api/incidencias', {
        headers: { 'Authorization': `Bearer ${token}` }
      }).then(res => res.json())
    ])
      .then(([docentesData, planesData, incidenciasData]) => {
        setDocentes(docentesData || []);
        setPlanes(planesData || []);
        // Usar la lista preset solicitada en vez de depender únicamente de la API
        setIncidencias(PRESET_INCIDENCIAS);
      })
      .catch(err => {
        console.error('Error al cargar datos:', err);
        toast.error({ text: 'Error al cargar datos: ' + err.message });
        // Asegurar que los estados no queden undefined
        setDocentes([]);
        setPlanes([]);
        setIncidencias([]);
      });
  }, []);

  const initials = useMemo(() => {
    if (!user) return '';
    return `${user.nombre[0] || ''}${user.apellido[0] || ''}`.toUpperCase();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) {
      toast.error({ text: 'No autenticado' });
      return;
    }

    // Validar que se haya seleccionado un docente
    if (!formData.docenteId) {
      toast.error({ text: 'Debe seleccionar un docente' });
      return;
    }

    setIsLoading(true);
    try {
      if (editandoPlanId) {
        // Actualizar plan existente
        const response = await fetch(`http://localhost:3000/api/plans/${editandoPlanId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            titulo: formData.titulo,
            descripcion: formData.descripcion,
            incidenciaId: formData.incidenciaId || undefined
          })
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Error al actualizar plan');
        }

        // Si hay acciones en el formulario, crear las nuevas acciones que aún no existen en la base
        if (acciones && acciones.length > 0) {
          // Las acciones nuevas usan id temporal que empieza por 'temp-'
          const accionesParaCrear = acciones.filter(a => typeof a.id === 'string' && a.id.startsWith('temp-'));
          // Filtrar acciones con descripción válida (>=5 chars)
          const invalidAcciones = accionesParaCrear.filter(a => !a.descripcion || a.descripcion.trim().length < 5);
          const validAcciones = accionesParaCrear.filter(a => a.descripcion && a.descripcion.trim().length >= 5);
          if (invalidAcciones.length > 0) {
            toast.error({ text: `${invalidAcciones.length} acción(es) omitida(s): la descripción debe tener al menos 5 caracteres` });
            console.warn('Acciones omitidas por descripción corta:', invalidAcciones);
          }
          if (accionesParaCrear.length > 0) {
            let accionesCreadas = 0;
            const accionesFallidas: any[] = [];
            for (const accion of validAcciones) {
              const fechaObjetivoISO = accion.fechaObjetivo ? new Date(accion.fechaObjetivo).toISOString() : undefined;
              try {
                const resp = await fetch('http://localhost:3000/api/acciones', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                  },
                  body: JSON.stringify({ planId: editandoPlanId, descripcion: accion.descripcion, fechaObjetivo: fechaObjetivoISO })
                });

                let respBody: any = null;
                try { respBody = await resp.json(); } catch { respBody = null; }

                if (!resp.ok) {
                  accionesFallidas.push({ accion, status: resp.status, body: respBody });
                  console.error('Fallo al crear acción al actualizar plan:', { accion, status: resp.status, body: respBody });
                } else {
                  accionesCreadas++;
                }
              } catch (err: any) {
                accionesFallidas.push({ accion, error: err?.message || String(err) });
                console.error('Error de red al crear acción al actualizar plan:', err);
              }
            }

            if (accionesCreadas > 0) {
              toast.success({ text: `Se agregaron ${accionesCreadas} ${accionesCreadas === 1 ? 'acción' : 'acciones'} al plan` });
            }
            if (accionesFallidas.length > 0) {
              toast.error({ text: `${accionesFallidas.length} acciones fallaron al crearse. Revisa la consola.` });
            }
            // Si el usuario tiene abierto el modal de ver plan y es el mismo plan, refrescar la vista con las acciones nuevas
            try {
              const refreshed = await fetchPlanById(token, editandoPlanId as string);
              if (refreshed && planSeleccionado && planSeleccionado.id === refreshed.id) {
                setPlanSeleccionado(refreshed as any);
              }
            } catch (err) {
              console.warn('No se pudo refrescar el plan tras agregar acciones al actualizar:', err);
            }
          }
        }

        toast.success({ text: 'Plan actualizado exitosamente' });
        const updated = await fetchAllPlans(token);
        setPlanes(updated);
        window.dispatchEvent(new Event('plans-updated'));
        resetForm();
        setIsLoading(false);
        return;
      }
      console.log('Creando plan con datos:', {
        titulo: formData.titulo,
        descripcion: formData.descripcion,
        docenteId: formData.docenteId,
        incidenciaId: formData.incidenciaId || undefined
      });

      // If selected incidencia is one of the PRESET_INCIDENCIAS (client-only), create it in the backend first
      let incidenciaIdToUse = formData.incidenciaId || undefined;
      try {
        const presetMatch = PRESET_INCIDENCIAS.find(i => i.id === formData.incidenciaId);
        if (presetMatch) {
          console.log('Selected preset incidencia, creating it in backend:', presetMatch.descripcion);
          const incResponse = await fetch('http://localhost:3000/api/incidencias', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ docenteId: formData.docenteId, descripcion: presetMatch.descripcion })
          });

          if (!incResponse.ok) {
            const err = await incResponse.json().catch(() => null);
            console.warn('Failed to create preset incidencia in backend:', err);
          } else {
            const incResult = await incResponse.json();
            incidenciaIdToUse = incResult.incidencia?.id || incResult.id || incidenciaIdToUse;
            console.log('Preset incidencia created with id:', incidenciaIdToUse);
          }
        }
      } catch (err) {
        console.warn('Error while creating preset incidencia:', err);
      }

      const planCreado = await createPlan(token, {
        titulo: formData.titulo,
        descripcion: formData.descripcion,
        docenteId: formData.docenteId,
        incidenciaId: incidenciaIdToUse || undefined
      });

      console.log('Plan creado:', planCreado);
      console.log('Acciones al enviar (antes de crear acciones):', acciones);

      // Si hay acciones, crearlas después de crear el plan
      if (acciones.length > 0 && planCreado.id) {
        console.log(`Creando ${acciones.length} acciones para el plan ${planCreado.id}`);
        // Filtrar acciones inválidas (descr <5)
        const invalidAcciones = acciones.filter(a => !a.descripcion || a.descripcion.trim().length < 5);
        const validAcciones = acciones.filter(a => a.descripcion && a.descripcion.trim().length >= 5);
        if (invalidAcciones.length > 0) {
          toast.error({ text: `${invalidAcciones.length} acción(es) omitida(s): la descripción debe tener al menos 5 caracteres` });
          console.warn('Acciones omitidas por descripción corta:', invalidAcciones);
        }

        let accionesCreadas = 0;
        const accionesFallidas: Array<{ accion: AccionTemp; status?: number; body?: any; error?: string }> = [];

        for (const accion of validAcciones) {
          // Convertir la fecha a formato ISO datetime si existe
          const fechaObjetivoISO = accion.fechaObjetivo
            ? new Date(accion.fechaObjetivo).toISOString()
            : undefined;

          console.log('Creando acción (request):', {
            planId: planCreado.id,
            descripcion: accion.descripcion,
            fechaObjetivo: fechaObjetivoISO
          });

          try {
            const response = await fetch('http://localhost:3000/api/acciones', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                planId: planCreado.id,
                descripcion: accion.descripcion,
                fechaObjetivo: fechaObjetivoISO
              })
            });

            let responseBody: any = null;
            try {
              responseBody = await response.json();
            } catch (jsonErr) {
              // Response not JSON
              responseBody = await response.text();
            }

            if (!response.ok) {
              console.error('Error al crear acción:', { status: response.status, body: responseBody });
              accionesFallidas.push({ accion, status: response.status, body: responseBody, error: typeof responseBody === 'object' ? responseBody.error || responseBody.message : String(responseBody) });
              toast.error({ text: `Fallo al crear acción: ${accion.descripcion} (status ${response.status})` });
              continue;
            }

            console.log('Acción creada (response):', responseBody);
            accionesCreadas++;
          } catch (err: any) {
            console.error('Error al crear acción (network):', err);
            accionesFallidas.push({ accion, error: err.message || String(err) });
            toast.error({ text: `Error de red al crear acción: ${accion.descripcion}` });
          }
        }

            console.log(`${accionesCreadas}/${acciones.length} acciones creadas exitosamente`);
            if (accionesFallidas.length > 0) {
              toast.error({ text: `${accionesFallidas.length} acciones fallaron al crearse. Revisa la consola.` });
              console.warn('Acciones fallidas detalle:', accionesFallidas);
            } else {
              toast.success({ text: `Plan creado con ${accionesCreadas} ${accionesCreadas === 1 ? 'acción' : 'acciones'}` });
            }

        // Refrescar el plan creado para asegurar que incluye las acciones recién agregadas
        try {
          const refreshedPlan = await fetchPlanById(token, planCreado.id);
          console.log('Plan refrescado con acciones:', refreshedPlan);
          const updated = await fetchAllPlans(token);
          setPlanes(updated);
          window.dispatchEvent(new Event('plans-updated'));
          // Si el usuario tiene abierto el modal de ver plan y es el mismo plan, actualizarlo
          if (planSeleccionado && planSeleccionado.id === refreshedPlan.id) {
            setPlanSeleccionado(refreshedPlan as any);
          }
        } catch (err) {
          console.warn('No se pudo refrescar el plan inmediatamente:', err);
          const updated = await fetchAllPlans(token);
          setPlanes(updated);
          window.dispatchEvent(new Event('plans-updated'));
        }
        // Cerrar el modal y limpiar el formulario
        resetForm();
      } else {
        toast.success({ text: 'Plan creado exitosamente' });
        const updated = await fetchAllPlans(token);
        setPlanes(updated);
        window.dispatchEvent(new Event('plans-updated'));
        resetForm();
      }
    } catch (error: any) {
      console.error('Error en handleSubmit:', error);
      toast.error({ text: 'Error: ' + error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({ docenteId: '', titulo: '', descripcion: '', incidenciaId: '' });
    setAcciones([]);
    setNuevaAccion({ descripcion: '', fechaObjetivo: '' });
    setMostrarModal(false);
    setEditandoPlanId(null);
  };

  


  const agregarAccion = () => {
    const desc = (nuevaAccion.descripcion || '').trim();
    if (!desc) {
      toast.error({ text: 'La descripción de la acción es obligatoria' });
      return;
    }
    if (desc.length < 5) {
      toast.error({ text: 'La descripción debe tener al menos 5 caracteres' });
      return;
    }
    // Fecha obligatoria y no anterior a hoy
    if (!nuevaAccion.fechaObjetivo) {
      toast.error({ text: 'La fecha objetivo es obligatoria' });
      return;
    }
    const fecha = new Date(nuevaAccion.fechaObjetivo);
    const today = new Date(); today.setHours(0,0,0,0);
    if (isNaN(fecha.getTime()) || fecha < today) {
      toast.error({ text: 'La fecha objetivo debe ser hoy o posterior' });
      return;
    }

    const nueva = {
      id: `temp-${Date.now()}`,
      descripcion: desc,
      fechaObjetivo: nuevaAccion.fechaObjetivo || ''
    };
    console.log('Agregando acción localmente:', nueva);
    setAcciones(prev => {
      const next = [...prev, nueva];
      console.log('Acciones ahora:', next);
      return next;
    });
    setNuevaAccion({ descripcion: '', fechaObjetivo: '' });
  };

  const eliminarAccion = (id: string) => {
    (async () => {
      try {
        // If it's a temporary local action, just remove locally
        if (typeof id === 'string' && id.startsWith('temp-')) {
          console.log('Eliminando acción localmente (temp):', id);
          setAcciones(prev => prev.filter(a => a.id !== id));
          return;
        }

        // Otherwise call backend to delete
        const token = localStorage.getItem('token');
        if (!token) { toast.error({ text: 'No autenticado' }); return; }
        await deleteAccion(token, id);
        // Remove from local state
        setAcciones(prev => prev.filter(a => a.id !== id));
        // If viewing this plan, refresh actions
        if (planSeleccionado && planSeleccionado.id) {
          try {
            const refreshed = await fetchPlanById(token, planSeleccionado.id);
            setPlanSeleccionado(refreshed as any);
          } catch (err) {
            console.warn('No se pudo refrescar el plan tras eliminar acción:', err);
          }
        }
      } catch (err: any) {
        console.error('Error al eliminar acción:', err);
        toast.error({ text: 'Error al eliminar acción: ' + (err.message || err) });
      }
    })();
  };

  const startEditAccion = (accion: AccionTemp) => {
    setEditingAccionId(accion.id);
    setEditAccion({ descripcion: accion.descripcion, fechaObjetivo: accion.fechaObjetivo || '' });
  };

  const cancelEditAccion = () => {
    setEditingAccionId(null);
    setEditAccion({ descripcion: '', fechaObjetivo: '' });
  };

  const saveEditAccion = async (id: string) => {
    try {
      const desc = (editAccion.descripcion || '').trim();
      if (!desc || desc.length < 5) { toast.error({ text: 'La descripción debe tener al menos 5 caracteres' }); return; }
      if (!editAccion.fechaObjetivo) { toast.error({ text: 'La fecha objetivo es obligatoria' }); return; }
      const fecha = new Date(editAccion.fechaObjetivo);
      const today = new Date(); today.setHours(0,0,0,0);
      if (isNaN(fecha.getTime()) || fecha < today) { toast.error({ text: 'La fecha objetivo debe ser hoy o posterior' }); return; }

      // If temp id, update locally
      if (id.startsWith('temp-')) {
        setAcciones(prev => prev.map(a => a.id === id ? { ...a, descripcion: desc, fechaObjetivo: editAccion.fechaObjetivo } : a));
        cancelEditAccion();
        return;
      }

      const token = localStorage.getItem('token');
      if (!token) { toast.error({ text: 'No autenticado' }); return; }
      await updateAccion(token, id, { descripcion: desc, fechaObjetivo: new Date(editAccion.fechaObjetivo).toISOString() });
      // Update local list
      setAcciones(prev => prev.map(a => a.id === id ? { ...a, descripcion: desc, fechaObjetivo: editAccion.fechaObjetivo } : a));
      // Refresh viewed plan
      if (planSeleccionado && planSeleccionado.id) {
        try {
          const refreshed = await fetchPlanById(token, planSeleccionado.id);
          setPlanSeleccionado(refreshed as any);
        } catch (err) { console.warn('No se pudo refrescar el plan tras editar acción:', err); }
      }
      cancelEditAccion();
      toast.success({ text: 'Acción actualizada' });
    } catch (err: any) {
      console.error('Error al actualizar acción:', err);
      toast.error({ text: 'Error: ' + (err.message || err) });
    }
  };

  const editarPlan = (plan: Plan) => {
    if (!plan.docente) {
      toast.error({ text: 'Error: Plan sin docente asignado' });
      return;
    }

    setEditandoPlanId(plan.id);
    setFormData({
      docenteId: plan.docente.id,
      titulo: plan.titulo,
      descripcion: plan.descripcion,
      incidenciaId: (plan.incidencia && plan.incidencia.id) ? plan.incidencia.id : ''
    });
    // Cargar acciones existentes del plan en el modal para que puedan editarse/añadirse
    const existingAcciones = (plan as any).acciones && Array.isArray((plan as any).acciones)
      ? (plan as any).acciones.map((a: any) => ({
          id: a.id ? a.id : `temp-${Date.now()}`,
          descripcion: a.descripcion || '',
          fechaObjetivo: a.fechaObjetivo || a.fecha || ''
        }))
      : [];
    setAcciones(existingAcciones);
    setMostrarModal(true);
  };

  const eliminarPlan = async (planId: string) => {
    if (!confirm('¿Estás seguro de que deseas eliminar este plan?')) return;

    const token = localStorage.getItem('token');
    if (!token) {
      toast.error({ text: 'No autenticado' });
      return;
    }

    try {
      const response = await fetch(`http://localhost:3000/api/plans/${planId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error al eliminar plan');
      }

      toast.success({ text: 'Plan eliminado exitosamente' });
      const updated = await fetchAllPlans(token);
      setPlanes(updated);
      window.dispatchEvent(new Event('plans-updated'));
    } catch (error: any) {
      toast.error({ text: 'Error: ' + error.message });
    }
  };

  const verPlan = (plan: Plan) => {
    setPlanSeleccionado(plan);
    setMostrarVerModal(true);
    setSelectedIncidencia(null);
    setAprobacionesPlan([]);

    // Try to resolve incidencia immediately from available data
    const resolved = findIncidenciaForPlan(plan);
    if (resolved) {
      setSelectedIncidencia(resolved);
    }

    // If not resolved, attempt to fetch incidencias from API and find by id
    const token = localStorage.getItem('token');
    if (!token) return;

    // Fetch acciones directly from the acciones endpoint to ensure we show the latest
    (async () => {
      try {
        const accionesResp = await fetchAccionesByPlan(token, plan.id as string);
        console.debug('fetchAccionesByPlan response raw:', accionesResp);
        const accionesArr = Array.isArray(accionesResp) ? accionesResp : (accionesResp && (accionesResp as any).acciones) ? (accionesResp as any).acciones : [];
        console.debug('fetchAccionesByPlan accionesArr:', accionesArr);
        setPlanSeleccionado(prev => prev ? ({ ...prev, acciones: accionesArr } as any) : prev);
      } catch (err) {
        console.warn('No se pudieron obtener acciones para el plan:', err);
      }
    })();

    // Determine possible incidencia id candidates on plan
    const p: any = plan as any;
    const candidates = [p.incidenciaId, p.incidencia_id, p.incidenciaID, p.incidencia, p.incidencia?.id];
    const ids = candidates.filter(Boolean).map(String);
    if (ids.length > 0) {
      fetchIncidencias(token)
        .then(list => {
          setIncidencias(list || []);
          for (const id of ids) {
            const found = list.find(i => i && i.id === id);
            if (found) {
              setSelectedIncidencia(found);
              break;
            }
          }
        })
        .catch(err => {
          console.warn('No se pudieron obtener incidencias para resolver el id:', err);
        });
    }

    // Always attempt to fetch aprobaciones for this plan (to show Decano's comentario)
    fetchAprobacionesByPlan(token, plan.id)
      .then(res => {
        const arr = Array.isArray(res) ? res : ((res as any)?.aprobaciones || []);
        setAprobacionesPlan(arr);
      })
      .catch(err => {
        console.warn('No se pudieron obtener aprobaciones:', err);
        setAprobacionesPlan([]);
      });
  };

  const getEstadoColor = (estado: string) => {
    const colors: Record<string, string> = {
      'Abierto': 'bg-blue-100 text-blue-700 border-blue-200',
      'En Progreso': 'bg-yellow-100 text-yellow-700 border-yellow-200',
      'Cerrado': 'bg-green-100 text-green-700 border-green-200',
      'Completado': 'bg-green-100 text-green-700 border-green-200',
    };
    return colors[estado] || 'bg-gray-100 text-gray-700 border-gray-200';
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('es-ES', {
        year: 'numeric', month: 'short', day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const findIncidenciaForPlan = (plan: Plan | null) => {
    if (!plan) return null as Incidencia | null;
    const p: any = plan as any;

    // 1) If incidencia is already an object with descripcion, return it
    if (p.incidencia && typeof p.incidencia === 'object') {
      const incObj = p.incidencia as Incidencia;
      if (incObj.descripcion) return incObj;
      if (incObj.id) return incidencias.find(i => i && i.id === incObj.id) || null;
    }

    // 2) If incidencia stored as a string id
    if (p.incidencia && typeof p.incidencia === 'string') {
      return incidencias.find(i => i && i.id === p.incidencia) || null;
    }

    // 3) Try several common id property names
    const idCandidates = [p.incidenciaId, p.incidencia_id, p.incidenciaID, p.incidencia?.id];
    for (const cand of idCandidates) {
      if (cand) {
        const found = incidencias.find(i => i && i.id === cand);
        if (found) return found;
      }
    }

    // 4) If plan has incidencias array, return first
    if (Array.isArray(p.incidencias) && p.incidencias.length > 0) {
      const first = p.incidencias[0];
      if (first && typeof first === 'object' && first.descripcion) return first as Incidencia;
      if (first && first.id) return incidencias.find(i => i && i.id === first.id) || null;
    }

    // 5) Fallback: try to match by partial descripcion if some field exists
    const descCandidates = [p.incidenciaDescripcion, p.incidencia_descripcion, p.incidencia?.descripcion];
    for (const d of descCandidates) {
      if (d) {
        const found = incidencias.find(i => i && i.descripcion && String(i.descripcion).toLowerCase().includes(String(d).toLowerCase()));
        if (found) return found;
      }
    }

    return null;
  };

  // Generar datos del reporte por docente (pendientes, completados, incumplidos)
  const computeReportData = () => {
    const today = new Date(); today.setHours(0,0,0,0);
    const pendingStates = new Set(['PendienteDecano', 'Activo', 'EnProgreso', 'Abierto', 'Aprobado']);
    const completedStates = new Set(['Completado', 'Cerrado']);

    return docentes.map(d => {
      const docentePlanes = (planes || []).filter(p => {
        const pid = (p as any).docente?.id || (p as any).docenteId || (p as any).userId || null;
        return pid === d.id;
      });

      let pendientes = 0;
      let completados = 0;
      let incumplidos = 0;

      for (const p of docentePlanes) {
        const estado = (p as any).estado || '';
        if (completedStates.has(estado)) {
          completados++;
        } else if (pendingStates.has(estado)) {
          pendientes++;
        } else {
          // if unknown state, consider pending by default
          pendientes++;
        }

        // Incumplidos: si alguna acción tiene fechaObjetivo anterior a hoy y plan no completado
        try {
          const accionesArr = (p as any).acciones || (p as any).plan_acciones || [];
          const hasIncumplida = Array.isArray(accionesArr) && accionesArr.some((a: any) => {
            const fecha = a.fechaObjetivo || a.fecha || a.fechaFin || a.fecha_fin || null;
            if (!fecha) return false;
            const dFecha = new Date(fecha);
            if (isNaN(dFecha.getTime())) return false;
            return dFecha < today && !completedStates.has(estado);
          });
          if (hasIncumplida) incumplidos++;
        } catch (err) {
          // ignore
        }
      }

      return {
        docenteId: d.id,
        nombre: `${d.nombre} ${d.apellido}`,
        escuela: d.school?.nombre || '',
        pendientes,
        completados,
        incumplidos,
        totalPlanes: docentePlanes.length
      };
    });
  };

  const exportReportCSV = (rows: any[]) => {
    const headers = ['Docente', 'Escuela', 'Planes Pendientes', 'Planes Completados', 'Planes Incumplidos', 'Total Planes'];
    const csvLines = [headers.join(',')];
    for (const r of rows) {
      const line = [r.nombre, r.escuela, String(r.pendientes), String(r.completados), String(r.incumplidos), String(r.totalPlanes)]
        .map(v => `"${String(v).replace(/"/g, '""')}"`).join(',');
      csvLines.push(line);
    }
    const csv = csvLines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte_docentes_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-screen flex flex-col">
      <Header
        user={user}
        initials={initials}
        navItems={navItems.map((label) => ({
          label,
          href: label === 'Dashboard' ? '/dashboard' : `/dashboard/${label.toLowerCase().replace(/\s+/g, '-')}`
        }))}
        activeItem="Asignar Planes"
        onLogout={() => {
          setUser(null);
          logoutUser(true);
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-8">
        <div className="mb-8">
          <GlassCard>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-slate-900 mb-2">Asignación de Planes de Mejoramiento</h1>
                <p className="text-slate-600">Crear y asignar planes de mejoramiento a los docentes</p>
              </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => setMostrarReporteModal(true)} className="flex items-center space-x-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200">
                    <FileText className="w-5 h-5" />
                    <span>Reportes por Docente</span>
                  </button>
                  <button onClick={() => setMostrarModal(true)} className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700">
                    <Plus className="w-5 h-5" />
                    <span>Nuevo Plan</span>
                  </button>
                </div>
            </div>
          </GlassCard>
        </div>

        <div className="p-6">
          {!Array.isArray(planes) || planes.length === 0 ? (
            <div className="text-center py-8 bg-white rounded-2xl shadow-md border border-slate-200">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500">No hay planes asignados aún</p>
            </div>
          ) : (
            <div className="space-y-4">
              {planes.map(plan => (
                <div key={plan.id} className="flex items-center justify-between p-4 bg-white border-2 border-slate-200 rounded-xl hover:shadow-md transition-all">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-linear-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center">
                      <FileText className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-slate-900">{plan.titulo}</h3>
                        <p className="text-sm text-slate-700 font-medium">
                          {plan.docente ? `${plan.docente.nombre} ${plan.docente.apellido}` : 'Sin docente asignado'}
                        </p>
                        <p className="text-xs text-slate-600">{plan.descripcion.substring(0, 60)}...</p>
                        {plan.incidencia && (
                          <p className="text-xs text-amber-700 mt-1">Incidencia: {String(plan.incidencia.descripcion).substring(0, 80)}{String(plan.incidencia.descripcion).length > 80 ? '...' : ''}</p>
                        )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getEstadoColor(plan.estado)}`}>{plan.estado}</span>
                    <button onClick={() => verPlan(plan)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Ver">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button onClick={() => editarPlan(plan)} className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors" title="Editar">
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button onClick={() => eliminarPlan(plan.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Eliminar">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* View Modal */}
        {mostrarVerModal && planSeleccionado && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={(e) => e.target === e.currentTarget && setMostrarVerModal(false)}>
            <div className="bg-white rounded-2xl p-8 max-w-3xl w-full mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-slate-900">Detalles del Plan</h2>
                <button onClick={() => setMostrarVerModal(false)} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Título</label>
                  <p className="text-slate-900 font-medium">{planSeleccionado.titulo}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Docente</label>
                  <p className="text-slate-900">
                    {planSeleccionado.docente
                      ? `${planSeleccionado.docente.nombre} ${planSeleccionado.docente.apellido}`
                      : 'Sin docente asignado'}
                  </p>
                  {planSeleccionado.docente && (
                    <p className="text-sm text-slate-600">{planSeleccionado.docente.email}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Descripción</label>
                  <p className="text-slate-900">{planSeleccionado.descripcion}</p>
                </div>
                {/* Incidencia asociada (resolver desde plan o desde lista local) */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Incidencia asociada</label>
                  {
                    (() => {
                      const inc = selectedIncidencia || findIncidenciaForPlan(planSeleccionado);
                      if (!inc) return <p className="text-sm text-slate-600">Sin incidencia asociada</p>;
                      return (
                        <>
                          <p className="text-amber-700 font-medium">{inc.descripcion}{inc.estado ? ` - ${inc.estado}` : ''}</p>
                          {inc.createdAt && (
                            <p className="text-xs text-slate-500">Registrada: {formatDate(inc.createdAt)}</p>
                          )}
                        </>
                      );
                    })()
                  }
                </div>

                {/* Acciones del plan */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Acciones</label>
                  {Array.isArray(planSeleccionado.acciones) && planSeleccionado.acciones.length > 0 ? (
                    <ul className="space-y-2">
                      {planSeleccionado.acciones.map((accion: any) => (
                        <li key={accion.id} className="p-3 bg-slate-50 rounded-lg">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-medium text-slate-900">{accion.descripcion}</p>
                              { (accion.fechaObjetivo || accion.fecha) && (
                                <p className="text-xs text-slate-500">Plazo: {formatDate(accion.fechaObjetivo || accion.fecha)}</p>
                              )}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-slate-500">No hay acciones registradas para este plan.</p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getEstadoColor(planSeleccionado.estado)}`}>
                      {planSeleccionado.estado}
                    </span>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Fecha de Creación</label>
                    <p className="text-slate-900">{formatDate(planSeleccionado.createdAt || planSeleccionado.createdAt)}</p>
                  </div>
                  {/* Mostrar comentario / respuesta del Decano si existe */}
                  {aprobacionesPlan && aprobacionesPlan.length > 0 && (
                    (() => {
                      const docAprob = aprobacionesPlan.find(a => (a.nivel || '').toLowerCase() === 'docente');
                      const decanoAprob = aprobacionesPlan.find(a => (a.nivel || '').toLowerCase() === 'decano');

                      return (
                        <>
                          {docAprob && (
                            <div className="col-span-2 p-4 bg-white/40 rounded-xl border border-white/30 mt-2">
                              <h3 className="text-sm font-semibold text-slate-800 mb-1">Respuesta del Docente</h3>
                              <p className="text-sm text-slate-700 font-medium">{docAprob.aprobado ? 'Aceptado' : 'Rechazado'}</p>
                              {docAprob.comentarios && (
                                <p className="text-sm text-slate-600 mt-2">{docAprob.comentarios}</p>
                              )}
                              <div className="mt-3">
                                <button
                                  onClick={async () => {
                                    // Open evidences modal and fetch evidences for first action (if any)
                                    setEvidenciasModalOpen(true);
                                    if (planSeleccionado && Array.isArray(planSeleccionado.acciones) && planSeleccionado.acciones.length > 0) {
                                      const firstAcc = planSeleccionado.acciones[0];
                                      if (!evidenciasList[firstAcc.id]) {
                                        try {
                                          setEvidenciasLoading(true);
                                          const list = await obtenerEvidenciasPorAccion(firstAcc.id);
                                          setEvidenciasList(prev => ({ ...prev, [firstAcc.id]: list }));
                                        } catch (err) {
                                          setEvidenciasList(prev => ({ ...prev, [firstAcc.id]: [] }));
                                        } finally {
                                          setEvidenciasLoading(false);
                                        }
                                      }
                                    }
                                  }}
                                  className="mt-2 inline-flex items-center px-3 py-1.5 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700"
                                >
                                  Ver Evidencias
                                </button>
                                {/* Inline evidences list for the first action (if loaded) */}
                                {planSeleccionado?.acciones?.[0] && evidenciasList[planSeleccionado.acciones[0].id] && (
                                  <>
                                    <div className="mt-3">
                                      {evidenciasList[planSeleccionado.acciones[0].id].length > 0 ? (
                                        <ul className="space-y-2">
                                          {evidenciasList[planSeleccionado.acciones[0].id].map(ev => (
                                            <li key={ev.id} className="flex items-center justify-between p-3 bg-white border rounded">
                                              <div>
                                                  <p className="text-sm font-medium">{ev.filename}</p>
                                                  {ev.comentario && <p className="text-xs text-slate-500">{ev.comentario}</p>}
                                                  {(ev as any).rechazada && (ev as any).observacionRechazo && (
                                                    <p className="text-xs text-red-600 mt-1">Observación: {(ev as any).observacionRechazo}</p>
                                                  )}
                                                </div>
                                              <div>
                                                <button
                                                  onClick={() => descargarEvidencia(ev.id, ev.filename)}
                                                  className="px-3 py-1.5 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                                                >
                                                  Descargar
                                                </button>
                                              </div>
                                            </li>
                                          ))}
                                        </ul>
                                      ) : (
                                        <p className="text-sm text-slate-500">No hay evidencias para la primera acción.</p>
                                      )}
                                    </div>

                                    {/* Director approval controls */}
                                    <div className="mt-4 border-t pt-3">
                                      <label className="block text-sm font-medium text-slate-700 mb-2">Observación</label>
                                      <textarea
                                        value={aprobacionComentario}
                                        onChange={(e) => setAprobacionComentario(e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm mb-3"
                                        placeholder="Agrega una observación (opcional antes de aprobar/rechazar)"
                                        rows={3}
                                      />
                                      <div className="flex gap-3">
                                        <button
                                          onClick={async () => {
                                            const token = localStorage.getItem('token');
                                            if (!token) { toast.error({ text: 'No autenticado' }); return; }
                                            if (!planSeleccionado) return;
                                            try {
                                              setIsAprobando(true);
                                              await aprobarPlan(token, planSeleccionado.id, true, aprobacionComentario, true);
                                              setPlanSeleccionado(prev => prev ? { ...prev, estado: 'Completado' } as any : prev);
                                              const updated = await fetchAllPlans(token);
                                              setPlanes(updated);
                                              window.dispatchEvent(new Event('plans-updated'));
                                              toast.success({ text: 'Plan marcado como Completado' });
                                            } catch (err: any) {
                                              toast.error({ text: 'Error: ' + (err.message || err) });
                                            } finally {
                                              setIsAprobando(false);
                                            }
                                          }}
                                          className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                                          disabled={isAprobando}
                                        >
                                          Aprobar
                                        </button>
                                        <button
                                          onClick={async () => {
                                            const token = localStorage.getItem('token');
                                            if (!token) { toast.error({ text: 'No autenticado' }); return; }
                                            if (!planSeleccionado) return;
                                            try {
                                              setIsAprobando(true);
                                              // Llamar nuevo endpoint para devolver el plan al docente para que suba evidencias
                                              await devolverPlanADocente(token, planSeleccionado.id);
                                              setPlanSeleccionado(prev => prev ? { ...prev, estado: 'EnProgreso' } as any : prev);
                                              const updated = await fetchAllPlans(token);
                                              setPlanes(updated);
                                              window.dispatchEvent(new Event('plans-updated'));
                                              toast.success({ text: 'Plan devuelto al docente para que suba evidencias' });
                                            } catch (err: any) {
                                              toast.error({ text: 'Error: ' + (err.message || err) });
                                            } finally {
                                              setIsAprobando(false);
                                            }
                                          }}
                                          className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                                          disabled={isAprobando}
                                        >
                                          Rechazar
                                        </button>
                                      </div>
                                    </div>
                                  </>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 mt-2">Por: {docAprob.aprobadoPor ? `${docAprob.aprobadoPor.nombre} ${docAprob.aprobadoPor.apellido}` : docAprob.aprobadoPor}</p>
                              <p className="text-xs text-slate-500">Fecha: {docAprob.fecha ? new Date(docAprob.fecha).toLocaleString('es-ES') : ''}</p>
                            </div>
                          )}

                          {decanoAprob && (
                            <div className="col-span-2 p-4 bg-white/40 rounded-xl border border-white/30 mt-2">
                              <h3 className="text-sm font-semibold text-slate-800 mb-1">Respuesta del Decano</h3>
                              <p className="text-sm text-slate-700 font-medium">{decanoAprob.aprobado ? 'Aprobado' : 'Rechazado'}</p>
                              {decanoAprob.comentarios && (
                                <p className="text-sm text-slate-600 mt-2">{decanoAprob.comentarios}</p>
                              )}
                              <p className="text-xs text-slate-500 mt-2">Por: {decanoAprob.aprobadoPor ? `${decanoAprob.aprobadoPor.nombre} ${decanoAprob.aprobadoPor.apellido}` : decanoAprob.aprobadoPor}</p>
                              <p className="text-xs text-slate-500">Fecha: {decanoAprob.fecha ? new Date(decanoAprob.fecha).toLocaleString('es-ES') : ''}</p>
                            </div>
                          )}
                        </>
                      );
                    })()
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {mostrarReporteModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={(e) => e.target === e.currentTarget && setMostrarReporteModal(false)}>
            <div className="bg-white rounded-2xl overflow-hidden max-w-4xl w-full mx-4 shadow-2xl max-h-[85vh]">
              <div className="px-6 py-6 bg-linear-to-r from-blue-600 to-indigo-600 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold">Actividad Docente</h2>
                    <p className="text-sm opacity-90">Generado: {new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                  </div>
                  <button onClick={() => setMostrarReporteModal(false)} className="p-2 text-white/80 hover:text-white">
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>

              <div className="p-6 bg-white">
                <p className="text-sm text-slate-700 mb-4">Participación y cumplimiento docente</p>

                <div className="bg-slate-50 p-4 rounded-lg mb-4">
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">Datos del Reporte</h3>
                  <div className="space-y-3">
                    {computeReportData().map(row => (
                      <div key={row.docenteId} className="p-3 bg-white border rounded-lg flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium">{row.nombre}</p>
                          <p className="text-xs text-slate-500">{(docentes.find(d=>d.id===row.docenteId)?.email) || ''}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-center">
                            <p className="text-xs text-slate-500">Pendientes</p>
                            <p className="font-semibold">{row.pendientes}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-slate-500">Completados</p>
                            <p className="font-semibold">{row.completados}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-slate-500">Incumplidos</p>
                            <p className="font-semibold text-red-600">{row.incumplidos}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button onClick={() => setMostrarReporteModal(false)} className="px-4 py-2 bg-gray-200 rounded-md">Cerrar</button>
                  <button onClick={() => exportReportCSV(computeReportData())} className="px-4 py-2 bg-blue-600 text-white rounded-md">Descargar Reporte</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {mostrarModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={(e) => e.target === e.currentTarget && resetForm()}>
            <div className="bg-white rounded-2xl p-8 max-w-2xl w-full mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-slate-900">{editandoPlanId ? 'Editar Plan de Mejoramiento' : 'Nuevo Plan de Mejoramiento'}</h2>
                <button onClick={resetForm} disabled={isLoading} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg disabled:opacity-50">
                  <X className="w-6 h-6" />
                </button>
              </div>

              

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Docente *</label>
                  <select
                    value={formData.docenteId}
                    onChange={(e) => setFormData({ ...formData, docenteId: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                    required
                    disabled={isLoading}
                  >
                    <option value="">Seleccionar docente...</option>
                    {docentes.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.nombre} {d.apellido} - {d.school?.nombre || 'Sin facultad'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Título del Plan *</label>
                  <input
                    type="text"
                    value={formData.titulo}
                    onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                    placeholder="Ej: Plan de mejoramiento para Cálculo I"
                    required
                    disabled={isLoading}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Descripción *</label>
                  <textarea
                    value={formData.descripcion}
                    onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 h-32 resize-none"
                    placeholder="Describe los objetivos..."
                    required
                    disabled={isLoading}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Incidencia (Opcional)</label>
                  <select
                    value={formData.incidenciaId}
                    onChange={(e) => setFormData({ ...formData, incidenciaId: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                    disabled={isLoading}
                  >
                    <option value="">Sin incidencia asociada</option>
                    {Array.isArray(incidencias) && incidencias
                      .filter(inc => inc != null && typeof inc === 'object' && inc.id && inc.descripcion && inc.estado)
                      .map(inc => (
                        <option key={inc.id} value={inc.id}>
                          {inc.descripcion} - {inc.estado}
                        </option>
                      ))}
                  </select>
                </div>

                {/* Sección de Acciones */}
                <div className="border-t border-slate-200 pt-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-slate-900">Acciones del Plan</h3>
                    <ListTodo className="w-5 h-5 text-indigo-600" />
                  </div>

                  {/* Lista de acciones agregadas */}
                  {acciones.length > 0 && (
                    <div className="space-y-2 mb-4">
                      {acciones.map(accion => (
                        <div key={accion.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                          {editingAccionId === accion.id ? (
                            <div className="flex-1 space-y-2">
                              <input
                                type="text"
                                value={editAccion.descripcion}
                                onChange={(e) => setEditAccion(prev => ({ ...prev, descripcion: e.target.value }))}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                              />
                              <input
                                type="date"
                                value={editAccion.fechaObjetivo}
                                onChange={(e) => setEditAccion(prev => ({ ...prev, fechaObjetivo: e.target.value }))}
                                className="px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                              />
                            </div>
                          ) : (
                            <div className="flex-1">
                              <p className="text-sm font-medium text-slate-900">{accion.descripcion}</p>
                              {accion.fechaObjetivo && (
                                <p className="text-xs text-slate-500">Fecha objetivo: {new Date(accion.fechaObjetivo).toLocaleDateString('es-ES')}</p>
                              )}
                            </div>
                          )}

                          <div className="ml-4 flex items-center gap-2">
                            {editingAccionId === accion.id ? (
                              <>
                                <button type="button" onClick={() => saveEditAccion(accion.id)} className="px-3 py-1 bg-green-600 text-white rounded">Guardar</button>
                                <button type="button" onClick={cancelEditAccion} className="px-3 py-1 bg-gray-200 rounded">Cancelar</button>
                              </>
                            ) : (
                              <>
                                <button type="button" onClick={() => startEditAccion(accion)} className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded">Editar</button>
                                <button type="button" onClick={() => eliminarAccion(accion.id)} className="p-1 text-red-500 hover:bg-red-50 rounded"><X className="w-4 h-4" /></button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Formulario para agregar nueva acción */}
                  <div className="space-y-3 p-4 bg-slate-50 rounded-xl">
                    <input
                      type="text"
                      value={nuevaAccion.descripcion}
                      onChange={(e) => setNuevaAccion({ ...nuevaAccion, descripcion: e.target.value })}
                      placeholder="Descripción de la acción..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                      disabled={isLoading}
                    />
                    <div className="flex items-center space-x-2">
                      <input
                        type="date"
                        value={nuevaAccion.fechaObjetivo}
                        onChange={(e) => setNuevaAccion({ ...nuevaAccion, fechaObjetivo: e.target.value })}
                        className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                        disabled={isLoading}
                      />
                      <button
                        type="button"
                        onClick={agregarAccion}
                        disabled={!nuevaAccion.descripcion.trim() || !nuevaAccion.fechaObjetivo || isLoading}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-1"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Agregar</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex space-x-4 pt-4">
                  <button type="button" onClick={resetForm} disabled={isLoading} className="flex-1 py-3 px-4 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 disabled:opacity-50">
                    Cancelar
                  </button>
                  <button type="submit" disabled={isLoading} className="flex-1 py-3 px-4 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 flex items-center justify-center space-x-2 disabled:opacity-50">
                    <Save className="w-5 h-5" />
                    <span>{isLoading ? (editandoPlanId ? 'Actualizando...' : 'Creando...') : (editandoPlanId ? 'Actualizar Plan' : 'Asignar Plan')}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
