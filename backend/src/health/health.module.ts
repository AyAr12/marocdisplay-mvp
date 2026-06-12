import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';

/**
 * Module de santé. Pas besoin d'importer PrismaModule : PrismaService est
 * fourni globalement (@Global), donc déjà injectable dans HealthController.
 */
@Module({
  controllers: [HealthController],
})
export class HealthModule {}