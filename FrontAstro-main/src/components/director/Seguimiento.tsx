import { useEffect, useMemo, useState } from "react"
import { BarChart3, CheckCircle, Clock, Download, Filter, TrendingUp, Eye, X } from 'lucide-react';
import GlassCard from '../common/GlassCard';
import { fetchPlanById, fetchIncidencias, fetchAprobacionesByPlan } from './request';
import { logoutUser } from "../../lib/auth";
import { Header } from '../Header';
import { fetchAllPlans, type Plan } from "./request";
import { toast } from "@pheralb/toast";

interface User {
  id: string
  email: string
  nombre: string
  apellido: string
  facultad: string
  role: Role
}

// Using Plan interface from request.ts

type Role = 'Director' | 'Docente' | 'Decano' | 'Administrador';

const NAV_ITEMS: Record<Role, string[]> = {
  Director: ['Dashboard', 'Asignar Planes', 'Seguimiento', 'Métricas', 'Estrategia'],
  Docente: ['Dashboard', 'Mis Planes', 'Evidencias'],
  Decano: ['Dashboard', 'Revisar Planes', 'Docentes', 'Reportes'],
  Administrador: ['Dashboard', 'Usuarios', 'Facultades', 'Reportes'],
};

const estados = ['todos', 'Abierto', 'En Progreso', 'Cerrado', 'Completado', 'Aprobado', 'pendiente', 'asignado', 'aceptado_docente', 'en_progreso', 'completado'];

export default function SeguimientoDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [aprobacionesPlan, setAprobacionesPlan] = useState<any[]>([]);
  const [incidenciasList, setIncidenciasList] = useState<any[]>([]);
  const [filtroFacultad, setFiltroFacultad] = useState<string>('todas');
  const [filtroEstado, setFiltroEstado] = useState<string>('todos');
  const [planes, setPlanes] = useState<Plan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navItems = user ? (NAV_ITEMS[user.role as Role] ?? []) : [];

  // Calcular estadísticas desde los planes reales
  // Asegurar que 'planes' siempre sea un array antes de usar .filter/.map
  const planesSafe = Array.isArray(planes) ? planes : [];
  const totalPlanes = planesSafe.length;
  const planesAprobados = planesSafe.filter(p => p.estado === 'Aprobado' || p.estado === 'Completado' || p.estado === 'Cerrado').length;
  const planesPendientes = planesSafe.filter(p => p.estado === 'Abierto').length;

  // Obtener facultades únicas desde los planes
  const facultadesFromPlanes = Array.from(new Set(planesSafe.map(p => p.docente.school?.nombre).filter(Boolean)));
  const facultades = ['todas', ...facultadesFromPlanes];
  // Filtrar planes según los filtros seleccionados
  const planesFiltrados = planesSafe.filter(plan => {
    const matchFacultad = filtroFacultad === 'todas' || plan.docente.school?.nombre === filtroFacultad;
    const estadoNormalizado = plan.estado.toLowerCase().replace(/\s+/g, '_');
    const filtroNormalizado = filtroEstado.toLowerCase().replace(/\s+/g, '_');
    const matchEstado = filtroEstado === 'todos' ||
      estadoNormalizado === filtroNormalizado ||
      plan.estado === filtroEstado;
    return matchFacultad && matchEstado;
  });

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

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    setIsLoading(true);
    fetchAllPlans(token)
      .then(data => {
        setPlanes(data);
        setIsLoading(false);
      })
      .catch(err => {
        toast.error({ text: 'Error al cargar planes: ' + err.message });
        setIsLoading(false);
      });
  }, []);

  const initials = useMemo(() => {
    if (!user) return '';
    const n = (user.nombre || '').trim();
    const a = (user.apellido || '').trim();
    const first = n ? n[0] : '';
    const last = a ? a[0] : '';
    const result = `${first}${last}`.toUpperCase();
    return result || '';
  }, [user]);

  async function openPlanDetails(plan: Plan) {
    setSelectedPlan(plan);
    setShowPlanModal(true);
    setAprobacionesPlan([]);

    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      // Fetch full plan details (acciones, incidencia object if available)
      const detailed = await fetchPlanById(token, plan.id);
      if (detailed) {
        // Normalize response: backend may return { plan: { ... } } or the plan object directly
        const p = (detailed as any).plan ? (detailed as any).plan : detailed as any;
        // Map common field name differences
        const normalized: any = {
          ...p,
          acciones: p.acciones || p.plan_acciones || p.actions || [],
          incidencia: p.incidencia || p.incidencia_id || p.incidenciaId || p.incidencias?.[0] || null,
          createdAt: p.createdAt || p.created_at || p.fechaCreacion || p.created
        };
        setSelectedPlan(normalized as Plan);
      }
    } catch (err) {
      console.warn('No se pudo obtener detalles del plan:', err);
    }

    try {
      const ap = await fetchAprobacionesByPlan(token, plan.id);
      const arr = Array.isArray(ap) ? ap : (ap.aprobaciones || []);
      setAprobacionesPlan(arr);
    } catch (err) {
      console.warn('No se pudieron cargar aprobaciones:', err);
    }

    try {
      const incs = await fetchIncidencias(token);
      setIncidenciasList(incs || []);
    } catch (err) {
      console.warn('No se pudieron cargar incidencias:', err);
    }
  }

  function navigateToDetails(plan: Plan) {
    // Redirect to the Assignar Planes page and include planId in query string
    const url = new URL(window.location.href);
    // Construct base path to Assignar Planes (keeps same origin)
    url.pathname = '/dashboard/asignar-planes';
    url.searchParams.set('planId', plan.id);
    window.location.href = url.toString();
  }

  return (
    <div className="h-screen flex flex-col items-center">
      <Header
        user={user}
        initials={initials}
        navItems={navItems.map((label) => ({
          label,
          href: label === 'Dashboard' ? '/dashboard' : `/dashboard/${label.toLowerCase().replace(/\s+/g, '-')}`
        }))}
        activeItem="Seguimiento"
        onLogout={() => {
          setUser(null);
          logoutUser(true);
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Header */}
        <div className="mb-8">
          <GlassCard>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-(--santoto-primary) mb-2 drop-shadow-md">
                  Seguimiento Institucional de Planes
                </h1>
                <p className="text-slate-800 font-medium drop-shadow">
                  Monitoreo y supervisión de todos los planes de mejoramiento
                </p>
              </div>
              <button className="flex items-center space-x-2 px-4 py-2 bg-(--santoto-primary) text-white rounded-xl hover:bg-(--santoto-primary)/90 transition-colors">
                <Download className="w-5 h-5" />
                <span>Exportar Reporte</span>
              </button>
            </div>
          </GlassCard>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-linear-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-slate-900">{totalPlanes}</span>
            </div>
            <p className="text-sm text-slate-600">Total de Planes</p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-linear-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-slate-900">{planesAprobados}</span>
            </div>
            <p className="text-sm text-slate-600">Planes Aprobados</p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-linear-to-br from-yellow-500 to-yellow-600 rounded-xl flex items-center justify-center">
                <Clock className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-slate-900">{planesPendientes}</span>
            </div>
            <p className="text-sm text-slate-600">Pendientes</p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-linear-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-slate-900">{totalPlanes}</span>
            </div>
            <p className="text-sm text-slate-600">Total Monitoreados</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 mb-8">
          <div className="flex items-center space-x-4 mb-4">
            <Filter className="w-5 h-5 text-slate-600" />
            <h3 className="text-lg font-semibold text-slate-900">Filtros</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Facultad</label>
              <select
                value={filtroFacultad}
                onChange={(e) => setFiltroFacultad(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {facultades.map(facultad => (
                  <option key={facultad || 'todas'} value={facultad || 'todas'}>
                    {(facultad || 'Todas').charAt(0).toUpperCase() + (facultad || 'Todas').slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Estado</label>
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {estados.map(estado => (
                  <option key={estado} value={estado}>
                    {estado.charAt(0).toUpperCase() + estado.slice(1).replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Tabla de planes */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
          <div className="p-6 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900">Planes Institucionales ({planesFiltrados.length})</h2>
          </div>
          <div className="p-6">
            {isLoading ? (
              <div className="text-center py-8">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                <p className="text-slate-500 mt-2">Cargando planes...</p>
              </div>
            ) : planesFiltrados.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-slate-500">No hay planes que coincidan con los filtros</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Docente</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Título</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Facultad</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Estado</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Fecha</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {planesFiltrados.map(plan => {
                      const getEstadoColor = (estado: string) => {
                        const colors: Record<string, string> = {
                          'Abierto': 'bg-blue-100 text-blue-700 border-blue-200',
                          'En Progreso': 'bg-yellow-100 text-yellow-700 border-yellow-200',
                          'Cerrado': 'bg-green-100 text-green-700 border-green-200',
                          'Completado': 'bg-green-100 text-green-700 border-green-200',
                          'Aprobado': 'bg-green-100 text-green-700 border-green-200',
                        };
                        return colors[estado] || 'bg-gray-100 text-gray-700 border-gray-200';
                      };

                      return (
                        <tr key={plan.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="py-3 px-4 text-sm text-slate-900">
                            {plan.docente.nombre} {plan.docente.apellido}
                          </td>
                          <td className="py-3 px-4 text-sm text-slate-900">{plan.titulo}</td>
                          <td className="py-3 px-4 text-sm text-slate-600">
                            {plan.docente.school?.nombre || 'Sin asignar'}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getEstadoColor(plan.estado)}`}>
                              {plan.estado}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-sm text-slate-600">
                            {new Date(plan.createdAt).toLocaleDateString('es-ES', {
                              year: 'numeric', month: 'short', day: 'numeric'
                            })}
                          </td>
                          <td className="py-3 px-4 text-sm text-slate-600">
                            <button
                              onClick={() => navigateToDetails(plan)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title={`Abrir Detalles del Plan ${plan.titulo}`}
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        {/* Modal de detalle del plan */}
                {showPlanModal && selectedPlan && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={(e) => e.target === e.currentTarget && setShowPlanModal(false)}>
            <div className="bg-white rounded-2xl p-6 max-w-3xl w-full mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-slate-900">{selectedPlan.titulo}</h2>
                <button onClick={() => setShowPlanModal(false)} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Docente</label>
                  <p className="text-slate-900">{selectedPlan.docente ? `${selectedPlan.docente.nombre} ${selectedPlan.docente.apellido}` : 'Sin docente asignado'}</p>
                  {selectedPlan.docente && <p className="text-sm text-slate-600">{selectedPlan.docente.email}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Descripción</label>
                  <p className="text-slate-900">{selectedPlan.descripcion}</p>
                </div>
                {selectedPlan.incidencia && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Incidencia asociada</label>
                    <p className="text-amber-700 font-medium">{typeof selectedPlan.incidencia === 'string' ? (incidenciasList.find(i => i.id === selectedPlan.incidencia)?.descripcion || selectedPlan.incidencia) : selectedPlan.incidencia.descripcion}</p>
                  </div>
                )}
                {aprobacionesPlan && aprobacionesPlan.length > 0 && (
                  <div className="p-4 bg-white/40 rounded-xl border border-white/30">
                    <h3 className="text-sm font-semibold text-slate-800 mb-1">Aprobaciones</h3>
                    {(() => {
                      const docAprob = aprobacionesPlan.find(a => (a.nivel || '').toLowerCase() === 'docente');
                      const decanoAprob = aprobacionesPlan.find(a => (a.nivel || '').toLowerCase() === 'decano');
                      return (
                        <>
                          {docAprob && (
                            <div className="mb-2">
                              <p className="text-sm font-medium">Docente: {docAprob.aprobado ? 'Aceptado' : 'Rechazado'}</p>
                              {docAprob.comentarios && <p className="text-sm text-slate-600">{docAprob.comentarios}</p>}
                            </div>
                          )}
                          {decanoAprob && (
                            <div className="mb-2">
                              <p className="text-sm font-medium">Decano: {decanoAprob.aprobado ? 'Aprobado' : 'Rechazado'}</p>
                              {decanoAprob.comentarios && <p className="text-sm text-slate-600">{decanoAprob.comentarios}</p>}
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}
                {selectedPlan.acciones && selectedPlan.acciones.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Acciones</label>
                    <ul className="space-y-2">
                      {selectedPlan.acciones.map((a: any) => (
                        <li key={a.id} className="p-3 bg-slate-50 rounded-lg">
                          <div className="flex items-center justify-between">
                            <p className="text-sm text-slate-900">{a.descripcion}</p>
                            { (a.fechaObjetivo || a.fecha) && <p className="text-xs text-slate-500">Plazo: {new Date(a.fechaObjetivo || a.fecha).toLocaleDateString('es-ES')}</p> }
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getEstadoColor(selectedPlan.estado)}`}>{selectedPlan.estado}</span>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Fecha de Creación</label>
                    <p className="text-slate-900">{new Date(selectedPlan.createdAt).toLocaleDateString('es-ES')}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}