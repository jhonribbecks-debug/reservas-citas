const path = require('path');

const repoPath = path.resolve(__dirname, '../../src/repositories/patient.repository.js');
const servicePath = path.resolve(__dirname, '../../src/services/patient.service.js');

const mockPatientRepo = {
  create: vi.fn(), update: vi.fn(), delete: vi.fn(), exists: vi.fn(),
  findByDocumentNumber: vi.fn(), hasAppointments: vi.fn(),
  getAll: vi.fn(), getById: vi.fn(),
};

function setupMock() {
  for (const p of [repoPath, servicePath]) delete require.cache[p];
  require.cache[repoPath] = { exports: mockPatientRepo };
}

function clearMock() {
  for (const p of [repoPath, servicePath]) delete require.cache[p];
}

let patientService;

describe('PatientService', () => {
  beforeEach(() => { setupMock(); patientService = require(servicePath); vi.clearAllMocks(); });
  afterEach(clearMock);

  describe('create', () => {
    it('debe crear con datos válidos', () => {
      const data = { document_type: 'DNI', document_number: '12345678', first_name: 'Juan', last_name: 'Pérez' };
      const expected = { id: 'abc', ...data };
      mockPatientRepo.findByDocumentNumber.mockReturnValue(null);
      mockPatientRepo.create.mockReturnValue(expected);
      expect(patientService.create(data)).toEqual(expected);
    });

    it('debe lanzar VALIDATION_ERROR si faltan campos', () => {
      expect(() => patientService.create({})).toThrow('document_number, first_name y last_name son obligatorios');
    });

    it('debe lanzar CONFLICT si documento duplicado', () => {
      mockPatientRepo.findByDocumentNumber.mockReturnValue({ id: 'existing' });
      expect(() => patientService.create({ document_number: 'x', first_name: 'a', last_name: 'b' }))
        .toThrow('Ya existe un paciente con ese número de documento');
    });
  });

  describe('update', () => {
    it('debe actualizar correctamente', () => {
      mockPatientRepo.exists.mockReturnValue(true);
      mockPatientRepo.update.mockReturnValue({ id: 'abc', first_name: 'Updated' });
      expect(patientService.update('abc', { first_name: 'Updated' }).first_name).toBe('Updated');
    });

    it('debe lanzar NOT_FOUND si no existe', () => {
      mockPatientRepo.exists.mockReturnValue(false);
      expect(() => patientService.update('x', {})).toThrow('Paciente no encontrado');
    });
  });

  describe('delete', () => {
    it('debe eliminar sin citas', () => {
      mockPatientRepo.exists.mockReturnValue(true);
      mockPatientRepo.hasAppointments.mockReturnValue(false);
      mockPatientRepo.delete.mockReturnValue(true);
      expect(patientService.delete('abc')).toEqual({ id: 'abc' });
    });

    it('debe lanzar CONFLICT si tiene citas', () => {
      mockPatientRepo.exists.mockReturnValue(true);
      mockPatientRepo.hasAppointments.mockReturnValue(true);
      expect(() => patientService.delete('abc')).toThrow('No se puede eliminar el paciente porque tiene citas asociadas');
    });
  });

  describe('getAll / getById', () => {
    it('debe delegar getAll', () => {
      mockPatientRepo.getAll.mockReturnValue({ items: [], total: 0 });
      expect(patientService.getAll({}, {})).toEqual({ items: [], total: 0 });
    });

    it('debe delegar getById', () => {
      mockPatientRepo.getById.mockReturnValue({ id: 'abc' });
      expect(patientService.getById('abc')).toEqual({ id: 'abc' });
    });
  });
});
