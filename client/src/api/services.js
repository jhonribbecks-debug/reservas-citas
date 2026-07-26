import http from './http';

export const getServices = (params) => http.get('/services', { params }).then((r) => r.data);

export const getService = (id) => http.get(`/services/${id}`).then((r) => r.data);

export const createService = (data) => http.post('/services', data).then((r) => r.data);

export const updateService = (id, data) => http.put(`/services/${id}`, data).then((r) => r.data);

export const deleteService = (id) => http.delete(`/services/${id}`).then((r) => r.data);
