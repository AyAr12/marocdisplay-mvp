import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { PrismaService } from '../common/prisma/prisma.service';

describe('HealthController', () => {
  let controller: HealthController;
  const mockPrisma = { $queryRaw: jest.fn() };

  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: mockPrisma }],
    }).compile();

    controller = moduleRef.get<HealthController>(HealthController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('est défini', () => {
    expect(controller).toBeDefined();
  });

  it('renvoie status "ok" et db "connected" quand la base répond', async () => {
    mockPrisma.$queryRaw.mockResolvedValueOnce([{ result: 1 }]);

    const res = await controller.check();

    expect(res.status).toBe('ok');
    expect(res.db).toBe('connected');
    expect(typeof res.timestamp).toBe('string');
    expect(mockPrisma.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('renvoie status "error" et db "disconnected" quand la base échoue', async () => {
    mockPrisma.$queryRaw.mockRejectedValueOnce(new Error('connection refused'));

    const res = await controller.check();

    expect(res.status).toBe('error');
    expect(res.db).toBe('disconnected');
    expect(typeof res.timestamp).toBe('string');
  });
});