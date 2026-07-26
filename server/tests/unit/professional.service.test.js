const path = require('path');

const repoPath = path.resolve(__dirname, '../../src/repositories/professional.repository.js');
const servicePath = path.resolve(__dirname, '../../src/services/professional.service.js');

const mockRepo = { create: vi.fn(), update: vi.fn(), delete: vi.fn(), exists: vi.fn(),
  findByDocumentNumber: vi.fn(), hasAppointments: vi.fn(), hasSchedules: vi.fn(),
  getAll: vi.fn(), getById: vi.fn() };

function setup() {
  for (const p of [repoPath, servicePath]) delete require.cache[p];
  require.cache[repoPath] = { exports: mockRepo };
}

function cleanup() {
  for (const p of [repoPath, servicePath]) delete require.cache[p];
}

let service;

describe('ProfessionalService', () => {
  beforeEach(() => { setup(); service = require(servicePath); vi.clearAllMocks(); });
  afterEach(cleanup);

  describe('create', () => {
    it('debe crear con datos válidos', () => {
      mockRepo.findByDocumentNumber.mockReturnValue(null);
      mockRepo.create.mockReturnValue({ id: 'abc' });
      expect(service.create({ document_number: '1', first_name: 'A', last_name: 'B', specialty: 'C' })).toEqual({ id: 'abc' });
    });

    it('debe rechazar si faltan campos', () => {
      expect(() => service.create({})).toThrow('document_number, first_name, last_name y specialty son obligatorios');
    });

    it('debe rechazar documento duplicado', () => {
      mockRepo.findByDocumentNumber.mockReturnValue({ id: 'existing' });
      expect(() => service.create({ document_number: '1', first_name: 'A', last_name: 'B', specialty: 'C' }))
        .toThrow('Ya existe un profesional con ese número de documento');
    });
  });

  describe('update', () => {
    it('debe actualizar correctamente', () => {
      mockRepo.exists.mockReturnValue(true);
      mockRepo.update.mockReturnValue({ id: 'abc', first_name: 'U' });
      expect(service.update('abc', { first_name: 'U' }).first_name).toBe('U');
    });

    it('debe lanzar NOT_FOUND', () => {
      mockRepo.exists.mockReturnValue(false);
      expect(() => service.update('x', {})).toThrow('Profesional no encontrado');
    });
  });

  describe('delete', () => {
    it('debe eliminar sin citas ni horarios', () => {
      mockRepo.exists.mockReturnValue(true);
      mockRepo.hasAppointments.mockReturnValue(false);
      mockRepo.hasSchedules.mockReturnValue(false);
      mockRepo.delete.mockReturnValue(true);
      expect(service.delete('abc')).toEqual({ id: 'abc' });
    });

    it('debe lanzar CONFLICT si tiene citas', () => {
      mockRepo.exists.mockReturnValue(true);
      mockRepo.hasAppointments.mockReturnValue(true);
      expect(() => service.delete('abc')).toThrow('citas asociadas');
    });

    it('debe lanzar CONFLICT si tiene horarios', () => {
      mockRepo.exists.mockReturnValue(true);
      mockRepo.hasAppointments.mockReturnValue(false);
      mockRepo.hasSchedules.mockReturnValue(true);
      expect(() => service.delete('abc')).toThrow('franjas horarias asociadas');
    });
  });

  describe('getAll / getById', () => {
    it('debe delegar getAll', () => {
      mockRepo.getAll.mockReturnValue({ items: [], total: 0 });
      expect(service.getAll({}, {})).toEqual({ items: [], total: 0 });
    });

    it('debe delegar getById', () => {
      mockRepo.getById.mockReturnValue({ id: 'abc' });
      expect(service.getById('abc')).toEqual({ id: 'abc' });
    });
  });
});
