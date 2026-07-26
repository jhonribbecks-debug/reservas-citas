import React, { useEffect, useState } from 'react';
import { CalendarCheck, DollarSign, Users, Stethoscope } from 'lucide-react';
import { getDashboardSummary, getTopServices, getTopPatients, getByProfessional } from '../api/dashboard';

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border p-5 flex items-center gap-4">
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon size={24} className="text-white" />
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getDashboardSummary().catch(() => null),
      getTopServices().catch(() => []),
      getTopPatients().catch(() => []),
      getByProfessional().catch(() => []),
    ]).then(([s, sv, pt, pr]) => {
      if (s) setSummary(s);
      setTopServices(Array.isArray(sv) ? sv : []);
      setTopPatients(Array.isArray(pt) ? pt : []);
      setByProfessional(Array.isArray(pr) ? pr : []);
    }).finally(() => setLoading(false));
  }, []);

  const total = summary ? Object.values(summary).reduce((a, b) => a + b, 0) : 0;
  const estimatedRevenue = topServices.reduce((acc, s) => acc + (s.total || 0) * (s.price || 0), 0);

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Cargando...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Panel de Control</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={CalendarCheck} label="Total Citas" value={total} color="bg-blue-500" />
        <StatCard icon={DollarSign} label="Ingreso Estimado" value={`S/ ${estimatedRevenue.toFixed(2)}`} color="bg-green-500" />
        <StatCard icon={Users} label="Pacientes" value={topPatients.length} color="bg-purple-500" />
        <StatCard icon={Stethoscope} label="Profesionales" value={byProfessional.length} color="bg-orange-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border p-5">
          <h2 className="font-semibold mb-3">Citas por Estado</h2>
          {summary ? (
            <div className="space-y-2">
              {Object.entries(summary).map(([k, v]) => (
                <div key={k} className="flex justify-between items-center">
                  <span className="capitalize text-gray-600">{k}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 bg-gray-200 rounded-full h-2">
                      <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${total ? (v / total) * 100 : 0}%` }} />
                    </div>
                    <span className="font-medium text-sm w-8 text-right">{v}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="text-gray-400 text-sm">Sin datos</p>}
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-5">
          <h2 className="font-semibold mb-3">Servicios más Solicitados</h2>
          {topServices.length > 0 ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500">
                  <th className="pb-2">Servicio</th>
                  <th className="pb-2">Citas</th>
                </tr>
              </thead>
              <tbody>
                {topServices.slice(0, 5).map((s, i) => (
                  <tr key={i} className="border-t">
                    <td className="py-1.5">{s.name || s.service_name || '-'}</td>
                    <td className="py-1.5">{s.total || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="text-gray-400 text-sm">Sin datos</p>}
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-5">
          <h2 className="font-semibold mb-3">Pacientes Frecuentes</h2>
          {topPatients.length > 0 ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500">
                  <th className="pb-2">Paciente</th>
                  <th className="pb-2">Citas</th>
                </tr>
              </thead>
              <tbody>
                {topPatients.slice(0, 5).map((p, i) => (
                  <tr key={i} className="border-t">
                    <td className="py-1.5">{p.patient_name || p.first_name ? `${p.first_name || ''} ${p.last_name || ''}`.trim() : '-'}</td>
                    <td className="py-1.5">{p.total || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="text-gray-400 text-sm">Sin datos</p>}
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-5">
          <h2 className="font-semibold mb-3">Distribución por Profesional</h2>
          {byProfessional.length > 0 ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500">
                  <th className="pb-2">Profesional</th>
                  <th className="pb-2">Citas</th>
                </tr>
              </thead>
              <tbody>
                {byProfessional.map((p, i) => (
                  <tr key={i} className="border-t">
                    <td className="py-1.5">{p.professional_name || p.first_name ? `${p.first_name || ''} ${p.last_name || ''}`.trim() : '-'}</td>
                    <td className="py-1.5">{p.total || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="text-gray-400 text-sm">Sin datos</p>}
        </div>
      </div>
    </div>
  );
}
