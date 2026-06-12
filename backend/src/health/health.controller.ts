import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../common/prisma/prisma.service';

interface HealthResponse {
  status: 'ok' | 'error';
  timestamp: string;
  db: 'connected' | 'disconnected';
}

/**
 * Endpoint de santé : GET /api/health
 * Sert de sonde pour le monitoring et la validation du chantier 0.
 * Teste la connexion Postgres avec un SELECT 1 ; si la requête échoue,
 * on renvoie db: "disconnected" / status: "error" sans planter le process.
 */
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: "État de santé de l'API et de la base de données" })
  async check(): Promise<HealthResponse> {
    let db: HealthResponse['db'] = 'connected';

    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      db = 'disconnected';
    }

    return {
      status: db === 'connected' ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      db,
    };
  }
}