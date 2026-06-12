import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * Module global : une seule instance de PrismaService partagée par toute
 * l'application. @Global() évite de réimporter PrismaModule dans chaque
 * module métier (auth, media, devices, ...).
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}