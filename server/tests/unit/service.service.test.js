const path = require('path');

const repoPath = path.resolve(__dirname, '../../src/repositories/service.repository.js');
const servicePath = path.resolve(__dirname, '../../src/services/service.service.js');

const mockRepo = { create: vi.fn(), update: vi.fn(), delete: vi.fn(), exists: vi.fn(),
  findByName: vi.fn(), hasAppointments: vi.fn(), getAll: vi.fn(), getById: vi.fn() };

function setup() {
  for (const p of [repoPath, servicePath]) delete require.cache[p];
  require.cache[repoPath] = { exports: mockRepo };
}

function cleanup() {
  for (const p of [repoPath, servicePath]) delete require.cache[p];
}

let service;

describe('ServiceService', () => {
  beforeEach(() => { setup(); service = require(servicePath); vi.clearAllMocks(); });
  afterEach(cleanup);

  describe('create', () => {
    it('debe crear con datos válidos', () => {
      mockRepo.findByName.mockReturnValue(null);
      mockRepo.create.mockReturnValue({ id: 'abc' });
      expect(service.create({ name: 'Test', duration_minutes: 30, price: 80 })).toEqual({ id: 'abc' });
    });

    it('debe rechazar si faltan campos', () => {
      expect(() => service.create({ name: 'T' })).toThrow('name, duration_minutes y price son obligatorios');
    });

    it('debe rechazar duración <= 0', () => {
      expect(() => service.create({ name: 'T', duration_minutes: 0, price: 10 })).toThrow('duration_minutes debe ser un número mayor a 0');
    });

    it('debe rechazar precio negativo', () => {
      expect(() => service.create({ name: 'T', duration_minutes: 30, price: -5 })).toThrow('price debe ser un número no negativo');
    });

    it('debe rechazar nombre duplicado', () => {
      mockRepo.findByName.mockReturnValue({ id: 'existing' });
      expect(() => service.create({ name: 'Test', duration_minutes: 30, price: 80 })).toThrow('Ya existe un servicio con ese nombre');
    });
  });

  describe('update', () => {
    it('debe actualizar correctamente', () => {
      mockRepo.exists.mockReturnValue(true);
      mockRepo.update.mockReturnValue({ id: 'abc', price: 100 });
      expect(service.update('abc', { price: 100 }).price).toBe(100);
    });

    it('debe lanzar NOT_FOUND', () => {
      mockRepo.exists.mockReturnValue(false);
      expect(() => service.update('x', {})).toThrow('Servicio no encontrado');
    });

    it('debe validar duration_minutes', () => {
      mockRepo.exists.mockReturnValue(true);
      expect(() => service.update('abc', { duration_minutes: -5 })).toThrow('duration_minutes debe ser un número mayor a 0');
    });
  });

  describe('delete', () => {
    it('debe eliminar sin citas', () => {
      mockRepo.exists.mockReturnValue(true);
      mockRepo.hasAppointments.mockReturnValue(false);
      mockRepo.delete.mockReturnValue(true);
      expect(service.delete('abc')).toEqual({ id: 'abc' });
    });

    it('debe lanzar CONFLICT si tiene citas', () => {
      mockRepo.exists.mockReturnValue(true);
      mockRepo.hasAppointments.mockReturnValue(true);
      expect(() => service.delete('abc')).toThrow('No se puede eliminar el servicio porque tiene citas asociadas');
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
