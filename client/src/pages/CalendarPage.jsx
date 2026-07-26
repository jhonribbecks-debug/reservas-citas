import React, { useEffect, useState, useRef } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { getAppointments, createAppointment, updateAppointment, changeAppointmentStatus, deleteAppointment } from '../api/appointments';
import { getPatients } from '../api/patients';
import { getProfessionals } from '../api/professionals';
import { getServices } from '../api/services';
import { X } from 'lucide-react';

const STATUS_COLORS = {
  programada: '#f59e0b',
  confirmada: '#3b82f6',
  completada: '#22c55e',
  cancelada: '#ef4444',
  no_asistio: '#6b7280',
};

export default function CalendarPage() {
  const calendarRef = useRef(null);
  const [events, setEvents] = useState([]);
  const [patients, setPatients] = useState([]);
  const [professionals, setProfessionals] = useState([]);
  const [services, setServices] = useState([]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ patient_id: '', professional_id: '', service_id: '', start_at: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [statusModal, setStatusModal] = useState(null);

  const loadData = async () => {
    const [pats, profs, svcs, appts] = await Promise.all([
      getPatients({ limit: 200 }).catch(() => ({ items: [] })),
      getProfessionals().catch(() => []),
      getServices().catch(() => []),
      getAppointments({ limit: 500 }).catch(() => ({ items: [] })),
    ]);
    setPatients(Array.isArray(pats) ? pats : pats.items || []);
    setProfessionals(Array.isArray(profs) ? profs : []);
    setServices(Array.isArray(svcs) ? svcs : []);

    const items = Array.isArray(appts) ? appts : appts.items || [];
    setEvents(items.map((a) => ({
      id: a.id,
      title: `${a.patient_first_name || ''} ${a.patient_last_name || ''} - ${a.service_name || ''}`,
      start: a.start_at,
      end: a.end_at,
      backgroundColor: STATUS_COLORS[a.status] || '#3b82f6',
      borderColor: STATUS_COLORS[a.status] || '#3b82f6',
      textColor: '#fff',
      extendedProps: { ...a },
    })));
  };

  useEffect(() => { loadData(); }, []);

  const handleDateSelect = (info) => {
    setSelectedEvent(null);
    setForm({
      patient_id: '',
      professional_id: '',
      service_id: '',
      start_at: info.startStr.slice(0, 16),
      notes: '',
    });
    setError('');
    setModal('create');
  };

  const handleEventClick = (info) => {
    setSelectedEvent(info.event.extendedProps);
    setForm({
      patient_id: info.event.extendedProps.patient_id || '',
      professional_id: info.event.extendedProps.professional_id || '',
      service_id: info.event.extendedProps.service_id || '',
      start_at: info.event.start?.toISOString().slice(0, 16) || '',
      notes: info.event.extendedProps.notes || '',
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

  const handleDrop = async (info) => {
    const apptId = info.event.id;
    const newStart = info.event.startStr.slice(0, 16).replace('T', ' ');
    try {
      await updateAppointment(apptId, { start_at: newStart });
      await loadData();
    } catch (e) {
      alert(e.message);
      calendarRef.current?.getApi().refetchEvents();
    }
  };

  const handleStatus = async (status) => {
    if (!selectedEvent) return;
    try {
      await changeAppointmentStatus(selectedEvent.id, status);
      setStatusModal(null);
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
  const endAt = service && form.start_at ? (() => {
    const d = new Date(form.start_at);
    d.setMinutes(d.getMinutes() + service.duration_minutes);
    return d.toISOString().slice(0, 16);
  })() : '';

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Calendario</h1>

      <div className="bg-white rounded-xl shadow-sm border p-4">
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay',
          }}
          locale="es"
          allDaySlot={false}
          slotMinTime="07:00"
          slotMaxTime="21:00"
          slotDuration="00:15"
          height="auto"
          events={events}
          selectable
          selectMirror
          dayMaxEvents
          weekends
          select={handleDateSelect}
          eventClick={handleEventClick}
          eventDrop={handleDrop}
          editable
          eventResizableFromStart
          eventDurationEditable
        />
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

            {selectedEvent && selectedEvent.status && (
              <div className="mb-4">
                <span className={`px-2 py-1 rounded-full text-xs font-medium text-white`}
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
                  {patients.map((p) => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Profesional</label>
                <select value={form.professional_id} onChange={(e) => setForm({ ...form, professional_id: e.target.value })} className="w-full border rounded-lg p-2 text-sm">
                  <option value="">Seleccionar</option>
                  {professionals.map((p) => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Servicio</label>
                <select value={form.service_id} onChange={(e) => setForm({ ...form, service_id: e.target.value })} className="w-full border rounded-lg p-2 text-sm">
                  <option value="">Seleccionar</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.duration_minutes}min)</option>)}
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
