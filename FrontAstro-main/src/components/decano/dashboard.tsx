import { BarChart3, Users, FileText, TrendingUp, Award, CheckCircle, LogOut } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { logoutUser } from '../../lib/auth';
import { fetchDecanoStats, fetchDepartamentos, type DecanoStats } from './request';
import { fetchAlertas, type Alerta } from '../../lib/dashboard.service';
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

export function DecanoDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<DecanoStats | null>(null);
  const [departamentos, setDepartamentos] = useState<Array<{ name: string; docentes: number; planes: number; cumplimiento: number }>>([]);
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const navItems = user ? (NAV_ITEMS[user.role as Role] ?? []) : [];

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
    }
  }, []);

  // Fetch decano statistics
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setIsLoading(false);
      return;
    }

    Promise.all([
      fetchDecanoStats(token),
      fetchDepartamentos(token),
      fetchAlertas()
    ])
      .then(([statsData, deptData, alertasData]) => {
        setStats(statsData);
        setDepartamentos(deptData.map(d => ({
          name: d.nombre,
          docentes: d.docentes,
          planes: d.planes,
          cumplimiento: d.cumplimiento
        })));
        setAlertas(Array.isArray(alertasData) ? alertasData : []);
        setIsLoading(false);
      })
      .catch(err => {
        toast.error({ text: 'Error al cargar estadísticas: ' + err.message });
        setIsLoading(false);
      });
  }, []);

  const facultyStats = stats ? [
    { label: 'Docentes en Facultad', value: stats.totalDocentes.toString(), icon: Users, color: 'blue', change: '+0' },
    { label: 'Planes Supervisados', value: stats.totalPlanes.toString(), icon: FileText, color: 'green', change: '+0' },
    { label: 'Tasa de Cumplimiento', value: `${stats.tasaCumplimiento}%`, icon: TrendingUp, color: 'emerald', change: '+0%' },
    { label: 'Planes Completados', value: stats.planesCompletados.toString(), icon: Award, color: 'purple', change: '+0' },
  ] : [];

  const criticalAlerts = alertas.length > 0 ? alertas : [
    { tipo: 'sin_alertas', mensaje: 'Sistema operando normalmente', detalle: 'No hay alertas críticas en este momento', cantidad: 0, prioridad: 'baja' }
  ];

  function handleAlertClick(alert: Alerta) {
    const tipo = (alert as any).tipo || '';
    let target = '/dashboard';
    switch (tipo) {
      case 'planes_vencer':
      case 'acciones_vencidas':
      case 'planes_pendientes_aprobacion':
      case 'planes_rechazados':
        target = '/dashboard/revisar-planes';
        break;
      case 'incidencias_pendientes':
        target = '/dashboard/seguimiento';
        break;
      case 'evidencias_revisar':
        target = '/dashboard/evidencias';
        break;
      default:
        target = '/dashboard';
    }
    try {
      window.location.href = target;
    } catch (e) {
      // fallback: no-op
    }
  }

  const initials = useMemo(() => {
    if (!user) return '';
    const n = (user.nombre || '').trim();
    const a = (user.apellido || '').trim();
    const first = n ? n[0] : '';
    const last = a ? a[0] : '';
    const result = `${first}${last}`.toUpperCase();
    return result || '';
  }, [user]);
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 backdrop-blur-md bg-white/30 rounded-2xl p-6 shadow-lg border-2 border-white/40">
        <h1 className="text-3xl font-bold text-(--santoto-primary) mb-2 drop-shadow-md">
          Panel del Decano
        </h1>
        <p className="text-slate-800 font-medium drop-shadow">
          Supervisión y gestión académica de la facultad
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {isLoading ? (
          <div className="col-span-4 flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          facultyStats.map((stat, index) => {
            const Icon = stat.icon;
            const colorClasses = {
              blue: 'from-blue-600 to-blue-700',
              green: 'from-emerald-600 to-emerald-700',
              emerald: 'from-teal-600 to-teal-700',
              purple: 'from-purple-600 to-purple-700',
            };

            return (
              <div key={index} className="backdrop-blur-md bg-white/60 rounded-2xl p-6 shadow-lg border-2 border-white/40 hover:shadow-xl hover:bg-white/70 transition-all duration-300">
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl bg-linear-to-br ${colorClasses[stat.color as keyof typeof colorClasses]} flex items-center justify-center shadow-lg`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-xs font-medium px-2 py-1 rounded-full bg-green-100 text-green-700">
                    {stat.change}
                  </span>
                </div>
                <div>
                  <p className="text-2xl font-bold text-(--santoto-primary) mb-1">{stat.value}</p>
                  <p className="text-sm text-slate-700 font-medium">{stat.label}</p>
                </div>
              </div>
            );
          }))}
      </div>        {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Department Performance */}
        <div className="lg:col-span-2">
          <div className="backdrop-blur-md bg-white/60 rounded-2xl shadow-lg border-2 border-white/40 mb-8">
            <div className="p-6 border-b border-white/30">
              <div className="flex items-center space-x-3">
                <BarChart3 className="w-6 h-6 text-(--santoto-primary)" />
                <h2 className="text-lg font-semibold text-(--santoto-primary)">Rendimiento por Facultad</h2>
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-6">
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : departamentos.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-slate-500">No hay datos de departamentos disponibles</p>
                  </div>
                ) : (
                  departamentos.map((dept, index) => (
                    <div key={index} className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">{dept.name}</h3>
                          <p className="text-xs text-slate-600">{dept.docentes} docentes • {dept.planes} planes activos</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-slate-900">{dept.cumplimiento}%</p>
                          <p className="text-xs text-slate-600">cumplimiento</p>
                        </div>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-3">
                        <div
                          className={`h-3 rounded-full transition-all duration-500 ${dept.cumplimiento >= 90 ? 'bg-linear-to-r from-green-500 to-emerald-500' :
                            dept.cumplimiento >= 80 ? 'bg-linear-to-r from-yellow-500 to-orange-500' :
                              'bg-linear-to-r from-red-500 to-red-600'
                            }`}
                          style={{ width: `${dept.cumplimiento}%` }}
                        ></div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button className="group backdrop-blur-md bg-white/60 rounded-2xl p-6 shadow-lg border-2 border-white/40 hover:shadow-xl hover:bg-white/70 transition-all duration-300 text-left">
              <div className="w-12 h-12 bg-linear-to-br from-(--santoto-primary) to-(--santoto-secondary) rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform duration-300">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-slate-900 mb-1">Asignar Planes</h3>
              <p className="text-sm text-slate-600">Crear nuevos planes de mejoramiento</p>
            </button>

            <button className="group backdrop-blur-md bg-white/60 rounded-2xl p-6 shadow-lg border-2 border-white/40 hover:shadow-xl hover:bg-white/70 transition-all duration-300 text-left">
              <div className="w-12 h-12 bg-linear-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform duration-300">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-slate-900 mb-1">Revisar Evidencias</h3>
              <p className="text-sm text-slate-600">Aprobar documentos subidos</p>
            </button>

            <button className="group backdrop-blur-md bg-white/60 rounded-2xl p-6 shadow-lg border-2 border-white/40 hover:shadow-xl hover:bg-white/70 transition-all duration-300 text-left">
              <div className="w-12 h-12 bg-linear-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform duration-300">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-slate-900 mb-1">Generar Reportes</h3>
              <p className="text-sm text-slate-600">Análisis y estadísticas</p>
            </button>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Critical Alerts */}
          <div className="backdrop-blur-md bg-white/60 rounded-2xl shadow-lg border-2 border-white/40">
            <div className="p-6 border-b border-white/30">
              <h3 className="text-lg font-semibold text-(--santoto-primary)">Alertas Críticas</h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {criticalAlerts.map((alert, index) => (
                  <button key={index} onClick={() => handleAlertClick(alert)} className="w-full text-left">
                    <div className="flex items-start space-x-3 p-3 rounded-xl bg-white/40 hover:shadow-md hover:bg-white/60 transition-all">
                      <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${alert.prioridad === 'alta' ? 'bg-red-500' :
                        alert.prioridad === 'media' ? 'bg-yellow-500' :
                          'bg-blue-500'
                        }`}></div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-900">{(alert as any).mensaje || (alert as any).message}</p>
                        <p className="text-xs text-slate-600">{(alert as any).detalle || ''} {(alert as any).cantidad ? `· ${ (alert as any).cantidad }` : ''}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Faculty Summary */}
          <div className="backdrop-blur-md bg-linear-to-br from-(--santoto-primary)/30 to-blue-500/30 rounded-2xl p-6 border-2 border-white/40 shadow-lg">
            <h3 className="text-lg font-semibold text-(--santoto-primary) mb-4 drop-shadow">Resumen de Facultad</h3>
            <div className="space-y-4">
              {isLoading ? (
                <div className="flex items-center justify-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                </div>
              ) : stats ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-800 font-medium">Docentes Activos</span>
                    <span className="text-sm font-semibold text-(--santoto-primary)">{stats.totalDocentes}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-800 font-medium">Planes Completados</span>
                    <span className="text-sm font-semibold text-(--santoto-primary)">{stats.planesCompletados}/{stats.totalPlanes}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-800 font-medium">Calidad Promedio</span>
                    <span className="text-sm font-semibold text-(--santoto-primary)">{(stats.tasaCumplimiento / 20).toFixed(1)}/5.0</span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-600 text-center">No hay datos disponibles</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}