import axios from 'axios';

const http = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const data = err.response?.data;
    const msg = data?.error?.message || err.message || 'Error de conexión';
    return Promise.reject(new Error(msg));
  },
);

export default http;
