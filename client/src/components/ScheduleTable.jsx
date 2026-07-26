import { Loader } from 'lucide-react';

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];

function buildRows(schedules) {
  if (!schedules || schedules.length === 0) return [];
  const byDay = {};
  for (const s of schedules) {
    if (!byDay[s.weekday]) byDay[s.weekday] = [];
    byDay[s.weekday].push(s);
  }
  return Object.keys(byDay).sort().map(w => ({
    day: WEEKDAYS[parseInt(w)],
    ranges: byDay[w].map(s => `${s.start_time} - ${s.end_time}`),
  }));
}

export default function ScheduleTable({ schedules, loading }) {
  try {
    const rows = buildRows(schedules);

    if (loading) {
      return <p className="text-xs text-gray-400 mt-1"><Loader size={12} className="inline animate-spin" /> Cargando horario...</p>;
    }

    if (!rows.length) {
      return <p className="text-xs text-amber-600 mt-1">Sin horario configurado</p>;
    }

    return (
      <div className="mt-2 border rounded-lg overflow-hidden bg-gray-50/50">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-gray-100 border-b">
              <th className="px-2.5 py-1.5 text-left font-semibold text-gray-600 w-1/3">Dia</th>
              <th className="px-2.5 py-1.5 text-left font-semibold text-gray-600">Horario de Atencion</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.day} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                <td className="px-2.5 py-1.5 font-medium text-gray-800">{r.day}</td>
                <td className="px-2.5 py-1.5 text-gray-600">{r.ranges.join(' / ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  } catch {
    return null;
  }
}
