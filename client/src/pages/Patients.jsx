import React, { useEffect, useState } from 'react';
import { Search, Plus, Pencil, Trash2, X } from 'lucide-react';
import { getPatients, createPatient, updatePatient, deletePatient } from '../api/patients';

const emptyForm = { document_type: 'DNI', document_number: '', first_name: '', last_name: '', phone: '', email: '', birth_date: '', notes: '' };

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    getPatients({ q: search || undefined, limit: 100 })
      .then((r) => setPatients(r.items || []))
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
      if (modal === 'create') await createPatient(form);
      else await updatePatient(form.id, form);
      setModal(null);
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este paciente?')) return;
    try {
      await deletePatient(id);
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Pacientes</h1>
        <button onClick={openCreate} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition">
          <Plus size={18} /> Nuevo
        </button>
      </div>

      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar paciente..."
          className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-300 outline-none"
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left p-3">Documento</th>
              <th className="text-left p-3">Nombres</th>
              <th className="text-left p-3">Apellidos</th>
              <th className="text-left p-3">Teléfono</th>
              <th className="text-left p-3">Email</th>
              <th className="text-right p-3">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-gray-400">Cargando...</td></tr>
            ) : patients.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-gray-400">Sin pacientes registrados</td></tr>
            ) : patients.map((p) => (
              <tr key={p.id} className="border-t hover:bg-gray-50">
                <td className="p-3">{p.document_type} {p.document_number}</td>
                <td className="p-3 font-medium">{p.first_name}</td>
                <td className="p-3">{p.last_name}</td>
                <td className="p-3">{p.phone || '-'}</td>
                <td className="p-3">{p.email || '-'}</td>
                <td className="p-3 text-right">
                  <button onClick={() => openEdit(p)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><Pencil size={16} /></button>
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
              <h2 className="text-lg font-semibold">{modal === 'create' ? 'Nuevo Paciente' : 'Editar Paciente'}</h2>
              <button onClick={() => setModal(null)}><X size={20} /></button>
            </div>
            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Tipo Doc.</label>
                  <select name="document_type" value={form.document_type} onChange={handleChange} className="w-full border rounded-lg p-2 text-sm">
                    <option>DNI</option><option>CE</option><option>PASAPORTE</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">N° Documento</label>
                  <input name="document_number" value={form.document_number} onChange={handleChange} required className="w-full border rounded-lg p-2 text-sm" />
                </div>
              </div>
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
                  <label className="block text-sm font-medium mb-1">Teléfono</label>
                  <input name="phone" value={form.phone} onChange={handleChange} className="w-full border rounded-lg p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Email</label>
                  <input name="email" value={form.email} onChange={handleChange} className="w-full border rounded-lg p-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Fecha Nac.</label>
                <input name="birth_date" type="date" value={form.birth_date} onChange={handleChange} className="w-full border rounded-lg p-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notas</label>
                <textarea name="notes" value={form.notes} onChange={handleChange} rows={2} className="w-full border rounded-lg p-2 text-sm" />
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
