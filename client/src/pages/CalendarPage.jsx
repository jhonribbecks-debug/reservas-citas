import React, { useEffect, useState } from 'react';
import { getAppointments, createAppointment, updateAppointment, changeAppointmentStatus, deleteAppointment } from '../api/appointments';
import { getPatients } from '../api/patients';
import { getProfessionals, getProfessional } from '../api/professionals';
import { getServices } from '../api/services';
import { X, Loader, ChevronLeft, ChevronRight } from 'lucide-react';

const STATUS_COLORS = {
  programada: '#f59e0b',
  confirmada: '#3b82f6',
  completada: '#22c55e',
  cancelada: '#ef4444',
  no_asistio: '#6b7280',
};

function extractList(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.items)) return data.items;
  return [];
}

function safeEvents(data) {
  try {
    const items = extractList(data).filter((a) => a && a.start_at);
    return items.map((a) => ({
      id: a.id,
      title: `${a.patient_first_name || ''} ${a.patient_last_name || ''} - ${a.service_name || ''}`,
      start: a.start_at,
      end: a.end_at,
      backgroundColor: STATUS_COLORS[a.status] || '#3b82f6',
      borderColor: STATUS_COLORS[a.status] || '#3b82f6',
      textColor: '#fff',
      extendedProps: { ...a },
    }));
  } catch {
    return [];
  }
}

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DAYS = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];

function getMonthGrid(year, month) {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const startPad = first.getDay();
  const cells = [];
  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let d = 1; d <= last.getDate(); d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

const STATUS_DOT = {
  programada: '#f59e0b',
  confirmada: '#3b82f6',
  completada: '#22c55e',
  cancelada: '#ef4444',
  no_asistio: '#6b7280',
};

export default function CalendarPage() {
  const today = new Date();
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [events, setEvents] = useState([]);
  const [patients, setPatients] = useState([]);
  const [professionals, setProfessionals] = useState([]);
  const [services, setServices] = useState([]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ patient_id: '', professional_id: '', service_id: '', start_at: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedProfSchedule, setSelectedProfSchedule] = useState(null);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [ready, setReady] = useState(false);
  const grid = getMonthGrid(viewDate.getFullYear(), viewDate.getMonth());

  const loadData = async () => {
    try {
      const [pats, profs, svcs, appts] = await Promise.all([
        getPatients({ limit: 200 }).catch(() => ({ items: [] })),
        getProfessionals().catch(() => ({ items: [] })),
        getServices().catch(() => ({ items: [] })),
        getAppointments({ limit: 500 }).catch(() => ({ items: [] })),
      ]);
      setPatients(extractList(pats));
      setProfessionals(extractList(profs));
      setServices(extractList(svcs));
      setEvents(safeEvents(appts));
    } catch {
      // fallback silencioso
    } finally {
      setReady(true);
    }
  };

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (!form.professional_id) { setSelectedProfSchedule(null); return; }
    setLoadingSchedule(true);
    getProfessional(form.professional_id)
      .then((r) => setSelectedProfSchedule(r?.schedules || []))
      .catch(() => setSelectedProfSchedule([]))
      .finally(() => setLoadingSchedule(false));
  }, [form.professional_id]);

  const handleEventClick = (ev) => {
    const ep = ev?.extendedProps || {};
    setSelectedEvent(ep);
    setForm({
      patient_id: ep.patient_id || '',
      professional_id: ep.professional_id || '',
      service_id: ep.service_id || '',
      start_at: (ev?.start || '').slice(0, 16) || '',
      notes: ep.notes || '',
    });
    setError('');
    setModal('edit');
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const data = { ...form, start_at: form.start_at.replace('T', ' ') };
      if (modal === 'create') await createAppointment(data);
      else if (selectedEvent) await updateAppointment(selectedEvent.id, data);
      setModal(null);
      await loadData();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (status) => {
    if (!selectedEvent) return;
    try {
      await changeAppointmentStatus(selectedEvent.id, status);
      setModal(null);
      await loadData();
    } catch (e) {
      alert(e.message);
    }
  };

  const handleDelete = async () => {
    if (!selectedEvent || !window.confirm('¿Eliminar esta cita?')) return;
    try {
      await deleteAppointment(selectedEvent.id);
      setModal(null);
      await loadData();
    } catch (e) {
      alert(e.message);
    }
  };

  const service = services.find((s) => s.id === form.service_id);
  let endAt = '';
  if (service && form.start_at) {
    try {
      const d = new Date(form.start_at);
      if (!isNaN(d.getTime())) {
        d.setMinutes(d.getMinutes() + service.duration_minutes);
        endAt = d.toISOString().slice(0, 16);
      }
    } catch { /* ignore invalid date */ }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Calendario</h1>

      <div className="bg-white rounded-xl shadow-sm border">
        {!ready ? (
          <div className="flex items-center justify-center h-64">
            <Loader className="animate-spin text-blue-600" size={32} />
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <div className="flex items-center gap-2">
                <button onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))} className="p-1.5 hover:bg-gray-100 rounded-lg"><ChevronLeft size={18} /></button>
                <h2 className="text-lg font-semibold min-w-[200px] text-center">{MONTHS[viewDate.getMonth()]} {viewDate.getFullYear()}</h2>
                <button onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))} className="p-1.5 hover:bg-gray-100 rounded-lg"><ChevronRight size={18} /></button>
                <button onClick={() => setViewDate(new Date(today.getFullYear(), today.getMonth(), 1))} className="ml-2 px-3 py-1 text-sm border rounded-lg hover:bg-gray-50">Hoy</button>
              </div>
            </div>
            <div className="grid grid-cols-7">
              {DAYS.map((d) => (
                <div key={d} className="text-center text-xs font-semibold text-gray-500 py-2 border-b bg-gray-50/50">{d}</div>
              ))}
              {grid.map((cell, i) => {
                if (!cell) return <div key={`e${i}`} className="min-h-[90px] bg-gray-50/30" />;
                const dayEvents = events.filter((e) => sameDay(new Date(e.start), cell));
                const isToday = sameDay(cell, today);
                const isWeekend = cell.getDay() === 0 || cell.getDay() === 6;
                return (
                  <div
                    key={cell.toISOString()}
                    onClick={() => {
                      setSelectedEvent(null);
                      setForm({ patient_id: '', professional_id: '', service_id: '', start_at: cell.toISOString().slice(0, 16), notes: '' });
                      setError('');
                      setModal('create');
                    }}
                    className={`min-h-[90px] border-b border-r p-1 cursor-pointer hover:bg-blue-50/50 transition text-sm ${isWeekend ? 'bg-gray-50/30' : ''}`}
                  >
                    <div className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-medium mb-0.5 ${isToday ? 'bg-blue-600 text-white' : 'text-gray-700'}`}>
                      {cell.getDate()}
                    </div>
                    <div className="space-y-0.5">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <div
                          key={ev.id}
                          onClick={(e) => { e.stopPropagation(); handleEventClick(ev); }}
                          className="flex items-center gap-1 px-1 py-0.5 rounded cursor-pointer hover:opacity-80"
                          style={{ backgroundColor: (STATUS_DOT[ev.extendedProps?.status] || '#3b82f6') + '20' }}
                        >
                          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: STATUS_DOT[ev.extendedProps?.status] || '#3b82f6' }} />
                          <span className="text-xs truncate leading-tight">{ev.title}</span>
                        </div>
                      ))}
                      {dayEvents.length > 3 && <div className="text-xs text-gray-400 pl-1">+{dayEvents.length - 3} más</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setModal(null)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                {modal === 'create' ? 'Nueva Cita' : selectedEvent ? `Cita: ${selectedEvent.patient_first_name || ''} ${selectedEvent.patient_last_name || ''}` : 'Editar Cita'}
              </h2>
              <button onClick={() => setModal(null)}><X size={20} /></button>
            </div>

            {selectedEvent?.status && (
              <div className="mb-4">
                <span className="px-2 py-1 rounded-full text-xs font-medium text-white"
                  style={{ backgroundColor: STATUS_COLORS[selectedEvent.status] || '#3b82f6' }}>
                  {selectedEvent.status}
                </span>
              </div>
            )}

            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
            {endAt && <div className="bg-blue-50 text-blue-700 p-3 rounded-lg mb-4 text-sm">Fin estimado: {endAt}</div>}

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Paciente</label>
                <select value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })} className="w-full border rounded-lg p-2 text-sm">
                  <option value="">Seleccionar</option>
                  {(patients || []).map((p) => <option key={p?.id} value={p?.id}>{p?.first_name || ''} {p?.last_name || ''}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Profesional</label>
                <select value={form.professional_id} onChange={(e) => setForm({ ...form, professional_id: e.target.value })} className="w-full border rounded-lg p-2 text-sm">
                  <option value="">Seleccionar</option>
                  {(professionals || []).map((p) => <option key={p?.id} value={p?.id}>{p?.first_name || ''} {p?.last_name || ''}</option>)}
                </select>
                {loadingSchedule ? (
                  <p className="text-xs text-gray-400 mt-1">Cargando horario...</p>
                ) : selectedProfSchedule && selectedProfSchedule.length > 0 ? (
                  <div className="mt-2 border rounded-lg overflow-hidden bg-gray-50/50">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-gray-100 border-b">
                          <th className="px-2.5 py-1.5 text-left font-semibold text-gray-600 w-1/3">Dia</th>
                          <th className="px-2.5 py-1.5 text-left font-semibold text-gray-600">Horario de Atencion</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const byDay = {};
                          for (const s of selectedProfSchedule) {
                            if (s && s.weekday != null) {
                              if (!byDay[s.weekday]) byDay[s.weekday] = [];
                              byDay[s.weekday].push(s);
                            }
                          }
                          const days = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];
                          return Object.keys(byDay).sort().map((w, i) => (
                            <tr key={w} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                              <td className="px-2.5 py-1.5 font-medium text-gray-800">{days[parseInt(w)]}</td>
                              <td className="px-2.5 py-1.5 text-gray-600">{byDay[w].map(s => `${s.start_time} - ${s.end_time}`).join(' / ')}</td>
                            </tr>
                          ));
                        })()}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Servicio</label>
                <select value={form.service_id} onChange={(e) => setForm({ ...form, service_id: e.target.value })} className="w-full border rounded-lg p-2 text-sm">
                  <option value="">Seleccionar</option>
                  {(services || []).map((s) => <option key={s?.id} value={s?.id}>{s?.name || ''} ({s?.duration_minutes || '?'}min)</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Inicio</label>
                <input type="datetime-local" value={form.start_at} onChange={(e) => setForm({ ...form, start_at: e.target.value })} className="w-full border rounded-lg p-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notas</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="w-full border rounded-lg p-2 text-sm" />
              </div>
            </div>

            <div className="flex justify-between mt-6">
              <div className="flex gap-2">
                {selectedEvent && selectedEvent.status === 'programada' && (
                  <div className="flex gap-1">
                    <button onClick={() => handleStatus('confirmada')} className="px-3 py-2 bg-blue-600 text-white rounded-lg text-xs hover:bg-blue-700">Confirmar</button>
                    <button onClick={() => handleStatus('cancelada')} className="px-3 py-2 bg-red-600 text-white rounded-lg text-xs hover:bg-red-700">Cancelar</button>
                  </div>
                )}
                {selectedEvent && selectedEvent.status === 'confirmada' && (
                  <div className="flex gap-1">
                    <button onClick={() => handleStatus('completada')} className="px-3 py-2 bg-green-600 text-white rounded-lg text-xs hover:bg-green-700">Completar</button>
                    <button onClick={() => handleStatus('cancelada')} className="px-3 py-2 bg-red-600 text-white rounded-lg text-xs hover:bg-red-700">Cancelar</button>
                    <button onClick={() => handleStatus('no_asistio')} className="px-3 py-2 bg-gray-600 text-white rounded-lg text-xs hover:bg-gray-700">No Asistió</button>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                {selectedEvent && (
                  <button onClick={handleDelete} className="px-3 py-2 border border-red-300 text-red-600 rounded-lg text-xs hover:bg-red-50">Eliminar</button>
                )}
                <button onClick={() => setModal(null)} className="px-3 py-2 border rounded-lg text-xs hover:bg-gray-50">Cerrar</button>
                <button onClick={handleSave} disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
