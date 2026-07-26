import React, { useEffect, useState } from 'react';
import { Search, Plus, Pencil, Trash2, X, Clock } from 'lucide-react';
import { getProfessionals, createProfessional, updateProfessional, deleteProfessional, getSchedules, createSchedule, deleteSchedule } from '../api/professionals';

const emptyForm = { document_number: '', first_name: '', last_name: '', specialty: '', phone: '', email: '', color: '#3788d8' };
const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export default function Professionals() {
  const [professionals, setProfessionals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [schedules, setSchedules] = useState([]);
  const [scheduleModal, setScheduleModal] = useState(null);
  const [scheduleForm, setScheduleForm] = useState({ weekday: 1, start_time: '08:00', end_time: '12:00' });

  const load = () => {
    setLoading(true);
    getProfessionals({ q: search || undefined })
      .then((r) => setProfessionals(Array.isArray(r) ? r : r.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [search]);

  const openCreate = () => { setForm(emptyForm); setError(''); setModal('create'); };
  const openEdit = (p) => { setForm({ ...p }); setError(''); setModal('edit'); };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      if (modal === 'create') await createProfessional(form);
      else await updateProfessional(form.id, form);
      setModal(null);
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este profesional?')) return;
    try { await deleteProfessional(id); load(); } catch (e) { alert(e.message); }
  };

  const openSchedules = async (prof) => {
    setForm(prof);
    try {
      const data = await getSchedules(prof.id);
      setSchedules(Array.isArray(data) ? data : []);
    } catch { setSchedules([]); }
    setScheduleModal(true);
  };

  const addSchedule = async () => {
    try {
      const data = await createSchedule(form.id, scheduleForm);
      setSchedules([...schedules, data]);
      setScheduleForm({ weekday: 1, start_time: '08:00', end_time: '12:00' });
    } catch (e) { alert(e.message); }
  };

  const removeSchedule = async (id) => {
    try { await deleteSchedule(id); setSchedules(schedules.filter((s) => s.id !== id)); } catch (e) { alert(e.message); }
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Profesionales</h1>
        <button onClick={openCreate} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition">
          <Plus size={18} /> Nuevo
        </button>
      </div>

      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar profesional..." className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-300 outline-none" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left p-3">Nombres</th>
              <th className="text-left p-3">Especialidad</th>
              <th className="text-left p-3">Teléfono</th>
              <th className="text-left p-3">Email</th>
              <th className="text-center p-3">Color</th>
              <th className="text-right p-3">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-gray-400">Cargando...</td></tr>
            ) : professionals.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-gray-400">Sin profesionales registrados</td></tr>
            ) : professionals.map((p) => (
              <tr key={p.id} className="border-t hover:bg-gray-50">
                <td className="p-3 font-medium">{p.first_name} {p.last_name}</td>
                <td className="p-3">{p.specialty}</td>
                <td className="p-3">{p.phone || '-'}</td>
                <td className="p-3">{p.email || '-'}</td>
                <td className="p-3 text-center"><span className="inline-block w-5 h-5 rounded-full border" style={{ backgroundColor: p.color }} /></td>
                <td className="p-3 text-right">
                  <button onClick={() => openSchedules(p)} className="p-1.5 text-green-600 hover:bg-green-50 rounded" title="Horarios"><Clock size={16} /></button>
                  <button onClick={() => openEdit(p)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded ml-1"><Pencil size={16} /></button>
                  <button onClick={() => handleDelete(p.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded ml-1"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setModal(null)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">{modal === 'create' ? 'Nuevo Profesional' : 'Editar Profesional'}</h2>
              <button onClick={() => setModal(null)}><X size={20} /></button>
            </div>
            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Nombres</label>
                  <input name="first_name" value={form.first_name} onChange={handleChange} required className="w-full border rounded-lg p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Apellidos</label>
                  <input name="last_name" value={form.last_name} onChange={handleChange} required className="w-full border rounded-lg p-2 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">N° Documento</label>
                  <input name="document_number" value={form.document_number} onChange={handleChange} required className="w-full border rounded-lg p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Especialidad</label>
                  <input name="specialty" value={form.specialty} onChange={handleChange} required className="w-full border rounded-lg p-2 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Teléfono</label>
                  <input name="phone" value={form.phone} onChange={handleChange} className="w-full border rounded-lg p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Email</label>
                  <input name="email" value={form.email} onChange={handleChange} className="w-full border rounded-lg p-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Color</label>
                <input name="color" type="color" value={form.color} onChange={handleChange} className="w-full border rounded-lg p-1 h-10" />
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

      {scheduleModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setScheduleModal(null)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Horarios — {form.first_name} {form.last_name}</h2>
              <button onClick={() => setScheduleModal(null)}><X size={20} /></button>
            </div>
            <div className="flex gap-2 mb-4">
              <select className="border rounded-lg p-2 text-sm" value={scheduleForm.weekday} onChange={(e) => setScheduleForm({ ...scheduleForm, weekday: Number(e.target.value) })}>
                {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
              </select>
              <input type="time" className="border rounded-lg p-2 text-sm" value={scheduleForm.start_time} onChange={(e) => setScheduleForm({ ...scheduleForm, start_time: e.target.value })} />
              <input type="time" className="border rounded-lg p-2 text-sm" value={scheduleForm.end_time} onChange={(e) => setScheduleForm({ ...scheduleForm, end_time: e.target.value })} />
              <button onClick={addSchedule} className="bg-blue-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-blue-700"><Plus size={16} /></button>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {schedules.length === 0 && <p className="text-gray-400 text-sm">Sin horarios registrados</p>}
              {schedules.map((s) => (
                <div key={s.id} className="flex items-center justify-between bg-gray-50 p-2 rounded-lg">
                  <span className="text-sm">{DAYS[s.weekday]} {s.start_time} – {s.end_time}</span>
                  <button onClick={() => removeSchedule(s.id)} className="text-red-500 hover:text-red-700"><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
