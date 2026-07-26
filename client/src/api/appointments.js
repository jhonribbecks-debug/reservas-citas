import http from './http';

export const getAppointments = (params) => http.get('/appointments', { params }).then((r) => r.data);

export const getAppointment = (id) => http.get(`/appointments/${id}`).then((r) => r.data);

export const createAppointment = (data) => http.post('/appointments', data).then((r) => r.data);

export const updateAppointment = (id, data) => http.put(`/appointments/${id}`, data).then((r) => r.data);

export const changeAppointmentStatus = (id, status) => http.patch(`/appointments/${id}/status`, { status }).then((r) => r.data);

export const deleteAppointment = (id) => http.delete(`/appointments/${id}`).then((r) => r.data);

export const getAvailability = (params) => http.get('/availability', { params }).then((r) => r.data);
