import { useEffect, useMemo, useState } from "react"
import { FileText, Calendar, CheckCircle, Clock, AlertCircle, ChevronRight, Eye } from 'lucide-react';
import { Header } from '../Header';
import { logoutUser } from "../../lib/auth";
import { fetchMyPlans, type Plan } from './request';
import { toast } from '@pheralb/toast';

interface User {
  id: string
  email: string
  nombre: string
  apellido: string
  facultad: string
  role: Role
}

type Role = 'Director' | 'Docente' | 'Decano' | 'Administrador';

const NAV_ITEMS: Record<Role, string[]> = {
  Director: ['Dashboard', 'Asignar Planes', 'Seguimiento', 'Métricas', 'Estrategia'],
  Docente: ['Dashboard', 'Mis Planes', 'Evidencias'],
  Decano: ['Dashboard', 'Revisar Planes', 'Docentes', 'Reportes'],
  Administrador: ['Dashboard', 'Usuarios', 'Facultades', 'Reportes Administrador'],
};


export default function DashboardPlanes() {
  const [user, setUser] = useState<User | null>(null);
  const [planes, setPlanes] = useState<Plan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [decision, setDecision] = useState<'aceptar' | 'rechazar' | null>(null);
  const [comentario, setComentario] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState<string>('todos');

  const navItems = user ? (NAV_ITEMS[user.role as Role] ?? []) : [];
  const hasActivePlan = planes.some(p => p.estado === 'Activo' || p.estado === 'EnProgreso');
  const navItemsForHeader = navItems.map((label) => ({
    label,
    href: label === 'Dashboard' ? '/dashboard' : `/dashboard/${label.toLowerCase().replace(/\s+/g, '-')}`,
    disabled: label === 'Evidencias' && !hasActivePlan
  }));

  // Safely parse stored user
  useEffect(() => {
    try {
      const stored = localStorage.getItem('user');
      if (stored) {
        const parsed = JSON.parse(stored);
        setUser(parsed);
      }
    } catch (e) {
      // If parsing fails, silently ignore and keep user null
      // Optionally: console.warn('Failed to parse stored user', e)
    }
  }, []);

  // Fetch planes del docente
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setIsLoading(false);
      return;
    }

    fetchMyPlans(token)
      .then(data => {
        setPlanes(data);
        setIsLoading(false);
      })
      .catch(err => {
        toast.error({ text: 'Error al cargar planes: ' + err.message });
        setIsLoading(false);
      });
  }, []);

  // Compute initials safely
  const initials = useMemo(() => {
    if (!user) return '';
    const n = (user.nombre || '').trim();
    const a = (user.apellido || '').trim();
    const first = n ? n[0] : '';
    const last = a ? a[0] : '';
    const result = `${first}${last}`.toUpperCase();
    return result || '';
  }, [user]);

  // Filtrar planes por estado
  const planesFiltrados = planes.filter(plan => {
    if (filtroEstado === 'todos') return true;
    return plan.estado.toLowerCase() === filtroEstado.toLowerCase();
  });

  // Estadísticas
  const planesCompletados = planes.filter(p => p.estado === 'completado').length;
  const planesEnProgreso = planes.filter(p => p.estado === 'EnProgreso').length;
  const planesPendientes = planes.filter(p => p.estado === 'pendiente').length;

  // Función para obtener color según estado
  const getEstadoColor = (estado: string) => {
    switch (estado.toLowerCase()) {
      case 'completado':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'EnProgreso':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'pendiente':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'rechazado':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  // Función para obtener ícono según estado
  const getEstadoIcon = (estado: string) => {
    switch (estado.toLowerCase()) {
      case 'completado':
        return <CheckCircle className="w-5 h-5" />;
      case 'en_progreso':
        return <Clock className="w-5 h-5" />;
      case 'pendiente':
        return <AlertCircle className="w-5 h-5" />;
      default:
        return <FileText className="w-5 h-5" />;
    }
  };

  return (
    <div className="h-screen flex flex-col items-center">
      <Header
        user={user}
        initials={initials}
        navItems={navItemsForHeader}
        activeItem="Mis Planes"
        onLogout={() => {
          setUser(null);
          logoutUser(true);
        }}
      />
      <main className="w-full py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8 backdrop-blur-md bg-white/30 rounded-2xl p-6 shadow-lg border-2 border-white/40">
            <h1 className="text-3xl font-bold text-[--santoto-primary] mb-2 drop-shadow-md">
              Mis Planes de Mejora
            </h1>
            <p className="text-slate-800 font-medium drop-shadow">
              Seguimiento de planes asignados y su progreso
            </p>
          </div>

          {/* Estadísticas */}
          {isLoading ? (
            <div className="flex justify-center items-center py-12 mb-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="backdrop-blur-md bg-white/60 rounded-2xl p-6 shadow-lg border-2 border-white/40">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-linear-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-white" />
                  </div>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900 mb-1">{planesCompletados}</p>
                  <p className="text-sm text-slate-600">Completados</p>
                </div>
              </div>

              <div className="backdrop-blur-md bg-white/60 rounded-2xl p-6 shadow-lg border-2 border-white/40">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-linear-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                    <Clock className="w-6 h-6 text-white" />
                  </div>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900 mb-1">{planesEnProgreso}</p>
                  <p className="text-sm text-slate-600">En Progreso</p>
                </div>
              </div>

              <div className="backdrop-blur-md bg-white/60 rounded-2xl p-6 shadow-lg border-2 border-white/40">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-linear-to-br from-yellow-500 to-yellow-600 rounded-xl flex items-center justify-center">
                    <AlertCircle className="w-6 h-6 text-white" />
                  </div>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900 mb-1">{planesPendientes}</p>
                  <p className="text-sm text-slate-600">Pendientes</p>
                </div>
              </div>
            </div>
          )}

          {/* Filtros */}
          <div className="backdrop-blur-md bg-white/60 rounded-2xl p-6 shadow-lg border-2 border-white/40 mb-8">
            <div className="flex items-center gap-4">
              <label className="text-sm font-medium text-slate-700">Filtrar por estado:</label>
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                className="px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="todos">Todos</option>
                <option value="pendiente">Pendiente</option>
                <option value="en_progreso">En Progreso</option>
                <option value="completado">Completado</option>
                <option value="rechazado">Rechazado</option>
              </select>
            </div>
          </div>

          {/* Lista de Planes */}
          {planesFiltrados.length === 0 ? (
            <div className="backdrop-blur-md bg-white/60 rounded-2xl shadow-lg border-2 border-white/40 p-12 text-center">
              <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-700 mb-2">
                No se encontraron planes
              </h3>
              <p className="text-slate-500">
                {filtroEstado !== 'todos' ? 'No hay planes con este estado' : 'No tienes planes asignados'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {planesFiltrados.map((plan) => (
                <div key={plan.id} className="backdrop-blur-md bg-white/60 rounded-2xl p-6 shadow-lg border-2 border-white/40 hover:shadow-xl transition-all duration-200">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <button
                          onClick={() => { setSelectedPlan(plan); setShowPlanModal(true); }}
                          aria-label={`Ver detalles del plan ${plan.titulo}`}
                          className="p-2 rounded-full bg-white/20 hover:bg-white/30 border border-white/20 mr-2"
                        >
                          <Eye className="w-5 h-5 text-slate-700" />
                        </button>
                        <h3 className="text-xl font-semibold text-slate-900">{plan.titulo}</h3>
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${getEstadoColor(plan.estado)}`}>
                          {getEstadoIcon(plan.estado)}
                          {plan.estado.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-slate-600 mb-3">{plan.descripcion}</p>

                      {/* Incidencia asignada (si existe) */}
                      {plan.incidencia && (
                        <div className="mb-2 text-sm text-slate-700">
                          <strong>Incidencia:</strong>{' '}
                          <span className="text-slate-600">{typeof plan.incidencia === 'string' ? plan.incidencia : plan.incidencia.descripcion}</span>
                        </div>
                      )}

                      {/* Acciones resumen */}
                      {plan.acciones && plan.acciones.length > 0 && (
                        <div className="mb-2 text-sm text-slate-600">
                          <strong>Acciones:</strong>{' '}
                          {plan.acciones.slice(0, 2).map(a => (
                            <span key={a.id} className="inline-block mr-2">{a.descripcion}{a.fecha ? ` (plazo: ${new Date(a.fecha).toLocaleDateString('es-ES')})` : ''}</span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-4 text-sm text-slate-500">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>Creado: {new Date(plan.createdAt).toLocaleDateString('es-ES')}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <button
                        onClick={() => { setSelectedPlan(plan); setShowPlanModal(true); }}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
                      >
                        Ver detalles
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Plan Decision Modal (quick view) */}
          {showPlanModal && selectedPlan && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="backdrop-blur-md bg-white/90 rounded-2xl p-6 max-w-3xl w-full mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">{selectedPlan.titulo}</h2>
                    <p className="text-sm text-slate-600">Plan ID: {selectedPlan.id}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowPlanModal(false)}
                      className="px-3 py-2 bg-slate-200 rounded-md"
                    >Cerrar</button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="p-4 bg-white/40 rounded-xl border border-white/30 md:col-span-2">
                    <h3 className="text-sm font-semibold text-slate-800 mb-1">Descripción</h3>
                    <p className="text-slate-900">{selectedPlan.descripcion}</p>
                  </div>

                  {/* Incidencia asociada */}
                  {selectedPlan.incidencia && (
                    <div className="p-4 bg-white/40 rounded-xl border border-white/30 md:col-span-2">
                      <h3 className="text-sm font-semibold text-slate-800 mb-1">Incidencia Asignada</h3>
                      <p className="text-slate-900">{typeof selectedPlan.incidencia === 'string' ? selectedPlan.incidencia : selectedPlan.incidencia.descripcion}</p>
                      {typeof selectedPlan.incidencia !== 'string' && selectedPlan.incidencia.createdAt && (
                        <p className="text-xs text-slate-500 mt-1">Registrada: {new Date(selectedPlan.incidencia.createdAt).toLocaleDateString('es-ES')}</p>
                      )}
                    </div>
                  )}

                  {/* Acciones del plan */}
                  {selectedPlan.acciones && selectedPlan.acciones.length > 0 && (
                    <div className="p-4 bg-white/40 rounded-xl border border-white/30 md:col-span-2">
                      <h3 className="text-sm font-semibold text-slate-800 mb-1">Acciones del Plan</h3>
                      <ul className="space-y-2">
                        {selectedPlan.acciones.map(a => (
                          <li key={a.id} className="p-3 bg-white/50 rounded-lg border border-white/20">
                            <div className="flex items-center justify-between">
                              <p className="text-sm text-slate-900">{a.descripcion}</p>
                              {a.fecha && <p className="text-xs text-slate-500">Plazo: {new Date(a.fecha).toLocaleDateString('es-ES')}</p>}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="p-4 bg-white/40 rounded-xl border border-white/30">
                    <h3 className="text-sm font-semibold text-slate-800 mb-1">Docente</h3>
                    <p className="text-slate-900 font-medium">{selectedPlan.docente.nombre} {selectedPlan.docente.apellido}</p>
                  </div>

                  <div className="p-4 bg-white/40 rounded-xl border border-white/30">
                    <h3 className="text-sm font-semibold text-slate-800 mb-1">Fecha de Creación</h3>
                    <p className="text-slate-900">{new Date(selectedPlan.createdAt).toLocaleDateString('es-ES')}</p>
                  </div>

                  <div className="p-4 bg-white/40 rounded-xl border border-white/30 md:col-span-2">
                    <h3 className="text-sm font-semibold text-slate-800 mb-1">Estado</h3>
                    <p className="text-slate-900 inline-block px-3 py-1 rounded-full bg-gray-50 border">{selectedPlan.estado}</p>
                  </div>
                </div>

                {/* Decision area */}
                <div className="mt-4 border-t border-white/30 pt-4">
                  <h3 className="text-lg font-semibold text-slate-900 mb-3">Decisión sobre el Plan</h3>
                        {
                          (() => {
                            const estadoLower = String(selectedPlan.estado || '').toLowerCase();
                            const decisionAllowed = !['aprobado', 'completado'].includes(estadoLower);
                            if (!decisionAllowed) {
                              return (
                                <div className="mb-4">
                                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl text-sm text-yellow-700">
                                    No puedes aceptar ni rechazar este plan porque su estado es "{selectedPlan.estado}".
                                  </div>
                                </div>
                              );
                            }

                            return (
                              <div className="flex gap-4 mb-4">
                                <button
                                  onClick={() => { setDecision('aceptar'); setShowDecisionModal(true); }}
                                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors"
                                >
                                  <CheckCircle className="w-5 h-5" />
                                  <span>Aceptar Plan</span>
                                </button>
                                <button
                                  onClick={() => { setDecision('rechazar'); setShowDecisionModal(true); }}
                                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors"
                                >
                                  <ChevronRight className="w-5 h-5" />
                                  <span>Rechazar Plan</span>
                                </button>
                              </div>
                            );
                          })()
                        }
                </div>
              </div>
            </div>
          )}

          {/* Confirmation Modal for Accept/Reject */}
          {showDecisionModal && selectedPlan && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
              <div className="backdrop-blur-md bg-white/90 rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl">
                <h2 className="text-2xl font-bold text-slate-900 mb-4">{decision === 'aceptar' ? 'Aceptar Plan' : 'Rechazar Plan'}</h2>
                <p className="text-slate-600 mb-4">{decision === 'aceptar' ? 'Al aceptar este plan, te comprometes a trabajar en su ejecución.' : 'Por favor, explica el motivo del rechazo del plan.'}</p>
                <div className="mb-6">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Comentario {decision === 'rechazar' && <span className="text-red-500">*</span>}</label>
                  <textarea
                    value={comentario}
                    onChange={(e) => setComentario(e.target.value)}
                    placeholder={decision === 'aceptar' ? 'Comentario opcional...' : 'Explica el motivo del rechazo...'}
                    rows={4}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => { setShowDecisionModal(false); setComentario(''); setDecision(null); }}
                    className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition-colors"
                  >Cancelar</button>
                  <button
                    onClick={async () => {
                      if (!selectedPlan || !decision) return;
                      const token = localStorage.getItem('token');
                      if (!token) { toast.error({ text: 'No hay sesión activa' }); return; }
                      setIsProcessing(true);
                      try {
                        const resp = await fetch(`http://localhost:3000/api/plans/${selectedPlan.id}/aprobar`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                          body: JSON.stringify({ aprobado: decision === 'aceptar', comentarios: comentario.trim() || undefined })
                        });
                        if (!resp.ok) {
                          const err = await resp.json();
                          throw new Error(err.error || 'Error al procesar decisión');
                        }
                        toast.success({ text: decision === 'aceptar' ? 'Plan aceptado exitosamente' : 'Plan rechazado' });
                        // refresh plans
                        try { const data = await fetchMyPlans(token); setPlanes(data); } catch {}
                        setShowDecisionModal(false);
                        setShowPlanModal(false);
                        setComentario('');
                        setDecision(null);
                      } catch (error: any) {
                        toast.error({ text: error.message });
                      } finally {
                        setIsProcessing(false);
                      }
                    }}
                    disabled={isProcessing || (decision === 'rechazar' && !comentario.trim())}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >{isProcessing ? 'Procesando...' : 'Confirmar'}</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}