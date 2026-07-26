import http from './http';

export const getPatients = (params) => http.get('/patients', { params }).then((r) => r.data);

export const getPatient = (id) => http.get(`/patients/${id}`).then((r) => r.data);

export const createPatient = (data) => http.post('/patients', data).then((r) => r.data);

export const updatePatient = (id, data) => http.put(`/patients/${id}`, data).then((r) => r.data);

export const deletePatient = (id) => http.delete(`/patients/${id}`).then((r) => r.data);
