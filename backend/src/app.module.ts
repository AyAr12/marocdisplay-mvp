import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './common/prisma/prisma.module';
import { HealthModule } from './health/health.module';

/**
 * Module racine du MVP.
 *
 * Pour le chantier 0, on importe uniquement :
 *  - ConfigModule (global) : charge .env dans process.env.
 *  - PrismaModule (global) : accès DB, requis par /health (db: "connected").
 *  - HealthModule : l'endpoint de santé.
 *
 * Les modules métier (auth, media, playlists, layouts, schedules, devices,
 * apps, assets...) seront ajoutés ici au fil des chantiers suivants.
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    HealthModule,
  ],
})
export class AppModule {}