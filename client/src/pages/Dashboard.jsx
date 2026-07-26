import React, { useEffect, useState } from 'react';
import { CalendarCheck, DollarSign, Users, Stethoscope, Clock } from 'lucide-react';
import { getDashboardSummary, getTopServices, getTopPatients, getByProfessional } from '../api/dashboard';
import { getAppointments } from '../api/appointments';

const STATUS_BADGE = {
  programada: 'bg-yellow-100 text-yellow-800',
  confirmada: 'bg-blue-100 text-blue-800',
  completada: 'bg-green-100 text-green-800',
  cancelada: 'bg-red-100 text-red-800',
  no_asistio: 'bg-gray-100 text-gray-800',
};

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border p-5 flex items-center gap-4">
      <div className={`p-3 rounded-lg shrink-0 ${color}`}>
        <Icon size={24} className="text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-500 truncate">{label}</p>
        <p className="text-2xl font-bold">{value ?? '-'}</p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [topServices, setTopServices] = useState([]);
  const [topPatients, setTopPatients] = useState([]);
  const [byProfessional, setByProfessional] = useState([]);
  const [todayAppts, setTodayAppts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    Promise.all([
      getDashboardSummary().catch(() => null),
      getTopServices().catch(() => []),
      getTopPatients().catch(() => []),
      getByProfessional().catch(() => []),
      getAppointments({ from: today, to: today, limit: 50 }).catch(() => ({ items: [] })),
    ]).then(([s, sv, pt, pr, ta]) => {
      if (s) setSummary(s);
      setTopServices(Array.isArray(sv) ? sv : []);
      setTopPatients(Array.isArray(pt) ? pt : []);
      setByProfessional(Array.isArray(pr) ? pr : []);
      setTodayAppts(ta?.items || []);
    }).finally(() => setLoading(false));
  }, []);

  const total = summary ? Object.values(summary).reduce((a, b) => a + b, 0) : 0;
  const estimatedRevenue = topServices.reduce((acc, s) => acc + (s.total_revenue || s.count * s.price || 0), 0);
  const totalPatients = topPatients.reduce((acc, p) => acc + (p.count || 0), 0);
  const completed = summary?.completada || 0;
  const completionRate = total > 0 ? ((completed / total) * 100).toFixed(1) : '0.0';

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Cargando...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Panel de Control</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        <StatCard icon={CalendarCheck} label="Total Citas" value={total} color="bg-blue-500" />
        <StatCard icon={DollarSign} label="Ingreso Estimado" value={`S/ ${estimatedRevenue.toFixed(2)}`} color="bg-green-500" />
        <StatCard icon={Users} label="Pacientes Atendidos" value={totalPatients} color="bg-purple-500" />
        <StatCard icon={Stethoscope} label="Profesionales" value={byProfessional.length} color="bg-orange-500" />
        <StatCard icon={Clock} label="Tasa Completadas" value={`${completionRate}%`} color="bg-teal-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border p-5">
            <h2 className="font-semibold mb-3">Citas por Estado</h2>
            {summary ? (
              <div className="space-y-3">
                {Object.entries(summary).map(([k, v]) => (
                  <div key={k}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="capitalize text-gray-600">{k.replace(/_/g, ' ')}</span>
                      <span className="font-medium">{v}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                      <div
                        className="h-2.5 rounded-full transition-all"
                        style={{
                          width: `${total ? (v / total) * 100 : 0}%`,
                          backgroundColor: k === 'completada' ? '#22c55e' : k === 'programada' ? '#f59e0b' : k === 'confirmada' ? '#3b82f6' : k === 'cancelada' ? '#ef4444' : '#6b7280',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-gray-400 text-sm">Sin datos</p>}
          </div>

          <div className="bg-white rounded-xl shadow-sm border p-5">
            <h2 className="font-semibold mb-3">Servicios más Solicitados</h2>
            {topServices.length > 0 ? (
              <div className="space-y-3">
                {topServices.slice(0, 5).map((s, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-sm truncate">{s.service_name}</span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-gray-400">{s.count} citas</span>
                      <span className="text-xs font-medium text-green-600">S/ {s.total_revenue?.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-gray-400 text-sm">Sin datos</p>}
          </div>

          <div className="bg-white rounded-xl shadow-sm border p-5">
            <h2 className="font-semibold mb-3">Pacientes Frecuentes</h2>
            {topPatients.length > 0 ? (
              <div className="space-y-2">
                {topPatients.slice(0, 5).map((p, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span>{p.patient_first_name} {p.patient_last_name}</span>
                    <span className="font-medium">{p.count} citas</span>
                  </div>
                ))}
              </div>
            ) : <p className="text-gray-400 text-sm">Sin datos</p>}
          </div>

          <div className="bg-white rounded-xl shadow-sm border p-5">
            <h2 className="font-semibold mb-3">Distribución por Profesional</h2>
            {byProfessional.length > 0 ? (
              <div className="space-y-2">
                {byProfessional.map((p, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span>{p.professional_first_name} {p.professional_last_name}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-20 bg-gray-200 rounded-full h-2">
                        <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${Math.min(100, (p.count / Math.max(...byProfessional.map(x => x.count))) * 100)}%` }} />
                      </div>
                      <span className="font-medium text-xs w-5 text-right">{p.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-gray-400 text-sm">Sin datos</p>}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-5">
          <h2 className="font-semibold mb-3">Agenda de Hoy</h2>
          {todayAppts.length > 0 ? (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {todayAppts.map((a) => (
                <div key={a.id} className="border-l-4 pl-3 py-1" style={{ borderLeftColor: a.status === 'completada' ? '#22c55e' : a.status === 'confirmada' ? '#3b82f6' : a.status === 'programada' ? '#f59e0b' : '#ef4444' }}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">{a.start_at?.slice(11, 16)}</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded ${STATUS_BADGE[a.status] || ''}`}>{a.status}</span>
                  </div>
                  <p className="text-sm font-medium">{a.patient_first_name} {a.patient_last_name}</p>
                  <p className="text-xs text-gray-500">{a.professional_first_name} {a.professional_last_name} – {a.service_name}</p>
                </div>
              ))}
            </div>
          ) : <p className="text-gray-400 text-sm">No hay citas para hoy</p>}
        </div>
      </div>
    </div>
  );
}
