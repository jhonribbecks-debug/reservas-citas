const dashboardRepository = require('../repositories/dashboard.repository.js');

class DashboardService {
  getStats() {
    return dashboardRepository.getStats();
  }

  getSummary(filters = {}) {
    const { from, to } = filters;
    return dashboardRepository.getSummary(from, to);
  }

  getToday() {
    return dashboardRepository.getToday();
  }

  getTopServices(filters = {}) {
    const { from, to, limit } = filters;
    return dashboardRepository.getTopServices(from, to, limit ? parseInt(limit, 10) : 5);
  }

  getTopPatients(filters = {}) {
    const { from, to, limit } = filters;
    return dashboardRepository.getTopPatients(from, to, limit ? parseInt(limit, 10) : 5);
  }

  getByProfessional(filters = {}) {
    const { from, to } = filters;
    return dashboardRepository.getByProfessional(from, to);
  }
}

module.exports = new DashboardService();
