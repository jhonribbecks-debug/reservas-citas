import http from './http';

export const getProfessionals = (params) => http.get('/professionals', { params }).then((r) => r.data);

export const getProfessional = (id) => http.get(`/professionals/${id}`).then((r) => r.data);

export const createProfessional = (data) => http.post('/professionals', data).then((r) => r.data);

export const updateProfessional = (id, data) => http.put(`/professionals/${id}`, data).then((r) => r.data);

export const deleteProfessional = (id) => http.delete(`/professionals/${id}`).then((r) => r.data);

export const getSchedules = (professionalId) => http.get(`/professionals/${professionalId}/schedules`).then((r) => r.data);

export const createSchedule = (professionalId, data) => http.post(`/professionals/${professionalId}/schedules`, data).then((r) => r.data);

export const deleteSchedule = (id) => http.delete(`/professionals/schedules/${id}`).then((r) => r.data);
