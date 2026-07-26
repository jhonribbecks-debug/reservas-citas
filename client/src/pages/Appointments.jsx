import React, { useEffect, useState, useCallback } from 'react';
import { Search, Plus, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { getAppointments, createAppointment, updateAppointment, changeAppointmentStatus, deleteAppointment } from '../api/appointments';
import { getPatients } from '../api/patients';
import { getProfessionals } from '../api/professionals';
import { getServices } from '../api/services';

const STATUS_BADGE = {
  programada: 'bg-yellow-100 text-yellow-800',
  confirmada: 'bg-blue-100 text-blue-800',
  completada: 'bg-green-100 text-green-800',
  cancelada: 'bg-red-100 text-red-800',
  no_asistio: 'bg-gray-100 text-gray-800',
};

const emptyForm = { patient_id: '', professional_id: '', service_id: '', start_at: '', notes: '' };

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: '', from: '', to: '', professionalId: '', status: '' });
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [patients, setPatients] = useState([]);
  const [professionals, setProfessionals] = useState([]);
  const [services, setServices] = useState([]);

  const loadRefs = useCallback(async () => {
    const [pats, profs, svcs] = await Promise.all([
      getPatients({ limit: 200 }).catch(() => ({ items: [] })),
      getProfessionals().catch(() => []),
      getServices().catch(() => []),
    ]);
    setPatients(Array.isArray(pats) ? pats : pats.items || []);
    setProfessionals(Array.isArray(profs) ? profs : []);
    setServices(Array.isArray(svcs) ? svcs : []);
  }, []);

  useEffect(() => { loadRefs(); }, [loadRefs]);

  const load = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 15 };
    if (filters.q) params.q = filters.q;
    if (filters.from) params.from = filters.from;
    if (filters.to) params.to = filters.to;
    if (filters.professionalId) params.professionalId = filters.professionalId;
    if (filters.status) params.status = filters.status;
    getAppointments(params)
      .then((r) => { setAppointments(r.items || []); setTotal(r.total || 0); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, filters]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setForm({ ...emptyForm, start_at: new Date().toISOString().slice(0, 16) });
    setError('');
    setModal('create');
  };

  const openEdit = (a) => {
    setForm({ patient_id: a.patient_id, professional_id: a.professional_id, service_id: a.service_id, start_at: a.start_at?.slice(0, 16) || '', notes: a.notes || '' });
    setError('');
    setModal('edit');
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const data = { ...form, start_at: form.start_at.replace('T', ' ') };
      if (modal === 'create') await createAppointment(data);
      else {
        const appt = appointments.find((a) => a.id === modal);
        if (appt) await updateAppointment(appt.id, data);
      }
      setModal(null);
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (id, status) => {
    try { await changeAppointmentStatus(id, status); load(); } catch (e) { alert(e.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta cita?')) return;
    try { await deleteAppointment(id); load(); } catch (e) { alert(e.message); }
  };

  const service = services.find((s) => s.id === form.service_id);
  const endAt = service && form.start_at ? (() => {
    const d = new Date(form.start_at);
    d.setMinutes(d.getMinutes() + service.duration_minutes);
    return d.toISOString().slice(0, 16);
  })() : '';

  const totalPages = Math.ceil(total / 15);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Citas</h1>
        <button onClick={openCreate} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition">
          <Plus size={18} /> Nueva Cita
        </button>
      </div>

      <div className="flex flex-wrap gap-3 items-end bg-white p-4 rounded-xl shadow-sm border">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={filters.q} onChange={(e) => { setFilters({ ...filters, q: e.target.value }); setPage(1); }} placeholder="Buscar..." className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-300 outline-none" />
        </div>
        <div>
          <input type="date" value={filters.from} onChange={(e) => { setFilters({ ...filters, from: e.target.value }); setPage(1); }} className="border rounded-lg p-2 text-sm" />
        </div>
        <div>
          <input type="date" value={filters.to} onChange={(e) => { setFilters({ ...filters, to: e.target.value }); setPage(1); }} className="border rounded-lg p-2 text-sm" />
        </div>
        <div>
          <select value={filters.professionalId} onChange={(e) => { setFilters({ ...filters, professionalId: e.target.value }); setPage(1); }} className="border rounded-lg p-2 text-sm">
            <option value="">Todos los profesionales</option>
            {professionals.map((p) => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div>
          <select value={filters.status} onChange={(e) => { setFilters({ ...filters, status: e.target.value }); setPage(1); }} className="border rounded-lg p-2 text-sm">
            <option value="">Todos los estados</option>
            <option value="programada">Programada</option>
            <option value="confirmada">Confirmada</option>
            <option value="completada">Completada</option>
            <option value="cancelada">Cancelada</option>
            <option value="no_asistio">No Asistió</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left p-3">Paciente</th>
              <th className="text-left p-3">Profesional</th>
              <th className="text-left p-3">Servicio</th>
              <th className="text-left p-3">Inicio</th>
              <th className="text-left p-3">Fin</th>
              <th className="text-center p-3">Estado</th>
              <th className="text-right p-3">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="p-6 text-center text-gray-400">Cargando...</td></tr>
            ) : appointments.length === 0 ? (
              <tr><td colSpan={7} className="p-6 text-center text-gray-400">Sin citas registradas</td></tr>
            ) : appointments.map((a) => (
              <tr key={a.id} className="border-t hover:bg-gray-50">
                <td className="p-3 font-medium">{a.patient_first_name} {a.patient_last_name}</td>
                <td className="p-3">{a.professional_first_name} {a.professional_last_name}</td>
                <td className="p-3">{a.service_name}</td>
                <td className="p-3">{a.start_at}</td>
                <td className="p-3">{a.end_at}</td>
                <td className="p-3 text-center">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_BADGE[a.status] || ''}`}>
                    {a.status}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <select
                    value=""
                    onChange={(e) => { if (e.target.value) handleStatus(a.id, e.target.value); }}
                    className="text-xs border rounded p-1 mr-1"
                  >
                    <option value="">Estado</option>
                    {a.status === 'programada' && <option value="confirmada">Confirmar</option>}
                    {a.status === 'programada' && <option value="cancelada">Cancelar</option>}
                    {a.status === 'confirmada' && <option value="completada">Completar</option>}
                    {a.status === 'confirmada' && <option value="cancelada">Cancelar</option>}
                    {a.status === 'confirmada' && <option value="no_asistio">No Asistió</option>}
                  </select>
                  {(a.status === 'programada' || a.status === 'confirmada') && (
                    <button onClick={() => openEdit(a)} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><X size={14} /></button>
                  )}
                  <button onClick={() => handleDelete(a.id)} className="p-1 text-red-600 hover:bg-red-50 rounded ml-1"><X size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="p-2 border rounded-lg disabled:opacity-30"><ChevronLeft size={18} /></button>
          <span className="text-sm text-gray-600">Pág {page} de {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="p-2 border rounded-lg disabled:opacity-30"><ChevronRight size={18} /></button>
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setModal(null)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">{modal === 'create' ? 'Nueva Cita' : 'Reprogramar Cita'}</h2>
              <button onClick={() => setModal(null)}><X size={20} /></button>
            </div>
            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
            {endAt && <div className="bg-blue-50 text-blue-700 p-3 rounded-lg mb-4 text-sm">Fin estimado: {endAt}</div>}
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Paciente</label>
                <select value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })} required className="w-full border rounded-lg p-2 text-sm">
                  <option value="">Seleccionar paciente</option>
                  {patients.map((p) => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Profesional</label>
                <select value={form.professional_id} onChange={(e) => setForm({ ...form, professional_id: e.target.value })} required className="w-full border rounded-lg p-2 text-sm">
                  <option value="">Seleccionar profesional</option>
                  {professionals.map((p) => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Servicio</label>
                <select value={form.service_id} onChange={(e) => setForm({ ...form, service_id: e.target.value })} required className="w-full border rounded-lg p-2 text-sm">
                  <option value="">Seleccionar servicio</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.duration_minutes} min, S/ {s.price?.toFixed(2)})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Inicio</label>
                <input type="datetime-local" value={form.start_at} onChange={(e) => setForm({ ...form, start_at: e.target.value })} required className="w-full border rounded-lg p-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notas</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="w-full border rounded-lg p-2 text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setModal(null)} className="px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">Cancelar</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
