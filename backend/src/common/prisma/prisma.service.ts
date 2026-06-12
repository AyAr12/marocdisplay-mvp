import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Wrapper NestJS autour de PrismaClient.
 *
 * - onModuleInit  : ouvre la connexion au démarrage du module.
 * - onModuleDestroy : ferme proprement la connexion à l'arrêt
 *   (déclenché par app.enableShutdownHooks() dans main.ts).
 *
 * Le service est exposé globalement par PrismaModule (@Global), donc
 * injectable dans n'importe quel module sans réimport.
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}