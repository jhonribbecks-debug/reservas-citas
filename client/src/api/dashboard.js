import http from './http';

export const getDashboardSummary = () => http.get('/dashboard/summary').then((r) => r.data);

export const getTopServices = () => http.get('/dashboard/top-services').then((r) => r.data);

export const getTopPatients = () => http.get('/dashboard/top-patients').then((r) => r.data);

export const getByProfessional = () => http.get('/dashboard/by-professional').then((r) => r.data);
