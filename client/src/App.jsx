import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import ErrorBoundary from './components/ErrorBoundary';
import Dashboard from './pages/Dashboard';
import CalendarPage from './pages/CalendarPage';
import Appointments from './pages/Appointments';
import Patients from './pages/Patients';
import Professionals from './pages/Professionals';
import Services from './pages/Services';

const routes = {
  dashboard: Dashboard,
  calendar: CalendarPage,
  appointments: Appointments,
  patients: Patients,
  professionals: Professionals,
  services: Services,
};

export default function App() {
  const [page, setPage] = useState('dashboard');
  const Page = routes[page] || Dashboard;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar current={page} onNavigate={setPage} />
      <main className="flex-1 overflow-y-auto p-6">
        <ErrorBoundary><Page /></ErrorBoundary>
      </main>
    </div>
  );
}
