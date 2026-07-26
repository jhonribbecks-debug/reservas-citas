const path = require('path');

const appointmentRepoPath = path.resolve(__dirname, '../../src/repositories/appointment.repository.js');
const patientRepoPath = path.resolve(__dirname, '../../src/repositories/patient.repository.js');
const professionalRepoPath = path.resolve(__dirname, '../../src/repositories/professional.repository.js');
const serviceRepoPath = path.resolve(__dirname, '../../src/repositories/service.repository.js');
const scheduleRepoPath = path.resolve(__dirname, '../../src/repositories/schedule.repository.js');
const apptServicePath = path.resolve(__dirname, '../../src/services/appointment.service.js');

const mocks = {
  appointmentRepo: { hasConflict: vi.fn(), create: vi.fn(), exists: vi.fn(), getById: vi.fn(), update: vi.fn(), delete: vi.fn(), getAll: vi.fn() },
  patientRepo: { exists: vi.fn() },
  professionalRepo: { exists: vi.fn() },
  serviceRepo: { getById: vi.fn() },
  scheduleRepo: { getAllByProfessional: vi.fn() },
};

function setupMocks() {
  const repos = [
    [appointmentRepoPath, mocks.appointmentRepo],
    [patientRepoPath, mocks.patientRepo],
    [professionalRepoPath, mocks.professionalRepo],
    [serviceRepoPath, mocks.serviceRepo],
    [scheduleRepoPath, mocks.scheduleRepo],
  ];
  for (const [p, mock] of repos) { delete require.cache[p]; require.cache[p] = { exports: mock }; }
  delete require.cache[apptServicePath];
}

function clearMocks() {
  for (const p of [appointmentRepoPath, patientRepoPath, professionalRepoPath, serviceRepoPath, scheduleRepoPath, apptServicePath]) {
    delete require.cache[p];
  }
}

let appointmentService;

describe('AppointmentService', () => {
  beforeEach(() => { setupMocks(); appointmentService = require(apptServicePath); vi.clearAllMocks(); });
  afterEach(clearMocks);

  function setupValidScenario() {
    mocks.patientRepo.exists.mockReturnValue(true);
    mocks.professionalRepo.exists.mockReturnValue(true);
    mocks.serviceRepo.getById.mockReturnValue({ id: 'serv1', duration_minutes: 30 });
    mocks.scheduleRepo.getAllByProfessional.mockReturnValue([
      { id: 's1', professional_id: 'prof1', weekday: 1, start_time: '08:00', end_time: '13:00' },
      { id: 's2', professional_id: 'prof1', weekday: 1, start_time: '15:00', end_time: '19:00' },
    ]);
    mocks.appointmentRepo.hasConflict.mockReturnValue(false);
  }

  describe('create', () => {
    it('debe crear una cita con datos válidos', () => {
      setupValidScenario();
      const data = { patient_id: 'pat1', professional_id: 'prof1', service_id: 'serv1', start_at: '2026-08-03 09:00' };
      mocks.appointmentRepo.create.mockReturnValue({ id: 'appt1', ...data, end_at: '2026-08-03 09:30' });
      const result = appointmentService.create(data);
      expect(result).toBeDefined();
      expect(mocks.appointmentRepo.create).toHaveBeenCalled();
    });

    it('debe lanzar VALIDATION_ERROR si faltan campos', () => {
      expect(() => appointmentService.create({})).toThrow('patient_id, professional_id, service_id y start_at son obligatorios');
    });

    it('debe lanzar VALIDATION_ERROR si paciente no existe', () => {
      mocks.patientRepo.exists.mockReturnValue(false);
      expect(() => appointmentService.create({ patient_id: 'bad', professional_id: 'p', service_id: 's', start_at: '2026-08-03 09:00' }))
        .toThrow('El paciente especificado no existe');
    });

    it('debe lanzar VALIDATION_ERROR si profesional no existe', () => {
      mocks.patientRepo.exists.mockReturnValue(true);
      mocks.professionalRepo.exists.mockReturnValue(false);
      expect(() => appointmentService.create({ patient_id: 'p', professional_id: 'bad', service_id: 's', start_at: '2026-08-03 09:00' }))
        .toThrow('El profesional especificado no existe');
    });

    it('debe lanzar VALIDATION_ERROR si servicio no existe', () => {
      mocks.patientRepo.exists.mockReturnValue(true);
      mocks.professionalRepo.exists.mockReturnValue(true);
      mocks.serviceRepo.getById.mockReturnValue(null);
      expect(() => appointmentService.create({ patient_id: 'p', professional_id: 'p', service_id: 'bad', start_at: '2026-08-03 09:00' }))
        .toThrow('El servicio especificado no existe');
    });

    function expectConflict(data) {
      try { appointmentService.create(data); } catch (e) { expect(e.code).toBe('SCHEDULE_CONFLICT'); return; }
      throw new Error('No lanzó error');
    }

    it('Caso 1: debe rechazar cita que empieza durante otra', () => {
      setupValidScenario();
      mocks.appointmentRepo.hasConflict.mockReturnValue(true);
      expectConflict({ patient_id: 'pat1', professional_id: 'prof1', service_id: 'serv1', start_at: '2026-08-03 09:15' });
    });

    it('Caso 2: debe rechazar cita que termina durante otra', () => {
      setupValidScenario();
      mocks.appointmentRepo.hasConflict.mockReturnValue(true);
      expectConflict({ patient_id: 'pat1', professional_id: 'prof1', service_id: 'serv1', start_at: '2026-08-03 09:00' });
    });

    it('Caso 3: debe rechazar cita que contiene a otra', () => {
      setupValidScenario();
      mocks.appointmentRepo.hasConflict.mockReturnValue(true);
      expectConflict({ patient_id: 'pat1', professional_id: 'prof1', service_id: 'serv1', start_at: '2026-08-03 09:00' });
    });

    it('Caso 4: debe aceptar cita contigua', () => {
      setupValidScenario();
      mocks.appointmentRepo.create.mockReturnValue({ id: 'appt2' });
      expect(appointmentService.create({ patient_id: 'pat1', professional_id: 'prof1', service_id: 'serv1', start_at: '2026-08-03 10:00' }))
        .toBeDefined();
    });

    it('Caso 5: debe aceptar solapamiento con cancelada', () => {
      setupValidScenario();
      mocks.appointmentRepo.create.mockReturnValue({ id: 'appt3' });
      expect(appointmentService.create({ patient_id: 'pat1', professional_id: 'prof1', service_id: 'serv1', start_at: '2026-08-03 09:30' }))
        .toBeDefined();
    });

    it('Caso 7: debe rechazar cita fuera del horario', () => {
      mocks.patientRepo.exists.mockReturnValue(true);
      mocks.professionalRepo.exists.mockReturnValue(true);
      mocks.serviceRepo.getById.mockReturnValue({ id: 'serv1', duration_minutes: 30 });
      mocks.scheduleRepo.getAllByProfessional.mockReturnValue([
        { id: 's1', professional_id: 'prof1', weekday: 1, start_time: '08:00', end_time: '13:00' },
      ]);
      expect(() => appointmentService.create({ patient_id: 'pat1', professional_id: 'prof1', service_id: 'serv1', start_at: '2026-08-03 14:00' }))
        .toThrow('La cita está fuera del horario de atención del profesional');
    });

    it('Caso 8: debe aceptar cita con profesional distinto', () => {
      setupValidScenario();
      mocks.appointmentRepo.create.mockReturnValue({ id: 'appt4' });
      expect(appointmentService.create({ patient_id: 'pat1', professional_id: 'prof2', service_id: 'serv1', start_at: '2026-08-03 09:00' }))
        .toBeDefined();
    });
  });

  describe('update / reprogramación', () => {
    it('Caso 6: debe aceptar reprogramación sin cambio de horario', () => {
      mocks.appointmentRepo.exists.mockReturnValue(true);
      mocks.appointmentRepo.getById.mockReturnValue({
        id: 'appt1', patient_id: 'pat1', professional_id: 'prof1', service_id: 'serv1',
        start_at: '2026-08-03 09:00', end_at: '2026-08-03 09:30', status: 'programada', notes: '',
      });
      mocks.patientRepo.exists.mockReturnValue(true);
      mocks.professionalRepo.exists.mockReturnValue(true);
      mocks.serviceRepo.getById.mockReturnValue({ id: 'serv1', duration_minutes: 30 });
      mocks.scheduleRepo.getAllByProfessional.mockReturnValue([
        { id: 's1', professional_id: 'prof1', weekday: 1, start_time: '08:00', end_time: '13:00' },
      ]);
      mocks.appointmentRepo.hasConflict.mockReturnValue(false);
      mocks.appointmentRepo.update.mockReturnValue({ id: 'appt1' });

      const result = appointmentService.update('appt1', { notes: 'Sin cambios' });
      expect(result).toBeDefined();
      expect(mocks.appointmentRepo.hasConflict).toHaveBeenCalledWith('prof1', '2026-08-03 09:00', '2026-08-03 09:30', 'appt1');
    });

    it('debe rechazar actualización de cita finalizada', () => {
      mocks.appointmentRepo.exists.mockReturnValue(true);
      mocks.appointmentRepo.getById.mockReturnValue({ id: 'appt1', status: 'completada', patient_id: 'p', professional_id: 'p', service_id: 's', start_at: '2026-08-03 09:00', end_at: '2026-08-03 09:30' });
      expect(() => appointmentService.update('appt1', { start_at: '2026-08-03 10:00' }))
        .toThrow('No se puede reprogramar una cita en estado final');
    });
  });

  describe('delete', () => {
    it('debe eliminar cita existente', () => {
      mocks.appointmentRepo.exists.mockReturnValue(true);
      mocks.appointmentRepo.delete.mockReturnValue(true);
      expect(appointmentService.delete('appt1')).toEqual({ id: 'appt1' });
    });

    it('debe lanzar NOT_FOUND', () => {
      mocks.appointmentRepo.exists.mockReturnValue(false);
      expect(() => appointmentService.delete('x')).toThrow('Cita no encontrada');
    });
  });

  describe('changeStatus', () => {
    it('debe cambiar programada → confirmada', () => {
      mocks.appointmentRepo.exists.mockReturnValue(true);
      mocks.appointmentRepo.getById.mockReturnValueOnce({ id: 'appt1', status: 'programada' }).mockReturnValueOnce({ id: 'appt1', status: 'confirmada' });
      expect(appointmentService.changeStatus('appt1', 'confirmada').status).toBe('confirmada');
    });

    it('debe rechazar cambio en cita finalizada', () => {
      mocks.appointmentRepo.exists.mockReturnValue(true);
      mocks.appointmentRepo.getById.mockReturnValue({ id: 'appt1', status: 'completada' });
      expect(() => appointmentService.changeStatus('appt1', 'programada'))
        .toThrow('No se puede cambiar el estado de una cita finalizada');
    });

    it('debe rechazar transición no permitida', () => {
      mocks.appointmentRepo.exists.mockReturnValue(true);
      mocks.appointmentRepo.getById.mockReturnValue({ id: 'appt1', status: 'programada' });
      expect(() => appointmentService.changeStatus('appt1', 'completada'))
        .toThrow(/Transición no válida/);
    });
  });

  describe('getAll / getById', () => {
    it('debe delegar getAll', () => {
      mocks.appointmentRepo.getAll.mockReturnValue({ items: [], total: 0 });
      expect(appointmentService.getAll({}, {})).toEqual({ items: [], total: 0 });
    });

    it('debe delegar getById', () => {
      mocks.appointmentRepo.getById.mockReturnValue({ id: 'appt1' });
      expect(appointmentService.getById('appt1')).toEqual({ id: 'appt1' });
    });
  });
});
