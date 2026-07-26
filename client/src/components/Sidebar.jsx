import React from 'react';
import {
  LayoutDashboard, Calendar, CalendarCheck, Users, Stethoscope, Syringe,
} from 'lucide-react';

const links = [
  { key: 'dashboard', label: 'Panel', icon: LayoutDashboard },
  { key: 'calendar', label: 'Calendario', icon: Calendar },
  { key: 'appointments', label: 'Citas', icon: CalendarCheck },
  { key: 'patients', label: 'Pacientes', icon: Users },
  { key: 'professionals', label: 'Profesionales', icon: Stethoscope },
  { key: 'services', label: 'Servicios', icon: Syringe },
];

export default function Sidebar({ current, onNavigate }) {
  return (
    <aside className="w-64 bg-slate-800 text-white flex flex-col shrink-0">
      <div className="p-4 font-bold text-lg border-b border-slate-700">
        Reservas de Citas
      </div>
      <nav className="flex-1 p-2 space-y-1">
        {links.map((link) => {
          const Icon = link.icon;
          const active = current === link.key;
          return (
            <button
              key={link.key}
              onClick={() => onNavigate(link.key)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition
                ${active ? 'bg-slate-700 text-white' : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'}`}
            >
              <Icon size={20} />
              <span>{link.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
