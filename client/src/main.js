import { render as renderDashboard } from './pages/dashboard.js';
import { render as renderCalendar } from './pages/calendar.js';
import { render as renderAppointments } from './pages/appointments.js';
import { render as renderPatients } from './pages/patients.js';
import { render as renderProfessionals } from './pages/professionals.js';
import { render as renderServices } from './pages/services.js';

const routes = {
  '#/': renderDashboard,
  '#/calendar': renderCalendar,
  '#/appointments': renderAppointments,
  '#/patients': renderPatients,
  '#/professionals': renderProfessionals,
  '#/services': renderServices,
};

const navLinks = [
  { href: '#/', label: 'Panel' },
  { href: '#/calendar', label: 'Calendario' },
  { href: '#/appointments', label: 'Citas' },
  { href: '#/patients', label: 'Pacientes' },
  { href: '#/professionals', label: 'Profesionales' },
  { href: '#/services', label: 'Servicios' },
];

function renderNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;

  const currentHash = window.location.hash || '#/';

  navbar.innerHTML = `
    <nav class="navbar">
      <ul class="nav-list">
        ${navLinks.map(link => `
          <li class="nav-item">
            <a href="${link.href}" class="nav-link ${link.href === currentHash ? 'active' : ''}">
              ${link.label}
            </a>
          </li>
        `).join('')}
      </ul>
    </nav>
  `;
}

function renderContent() {
  const hash = window.location.hash || '#/';
  const render = routes[hash] || renderDashboard;
  const content = document.getElementById('content');
  if (content) {
    content.innerHTML = render();
  }
}

function init() {
  renderNavbar();
  renderContent();

  window.addEventListener('hashchange', () => {
    renderNavbar();
    renderContent();
  });
}

document.addEventListener('DOMContentLoaded', init);
