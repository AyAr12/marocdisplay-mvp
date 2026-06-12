import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  const port = Number(config.get('PORT', 4000));
  const corsOrigin = config.get<string>('CORS_ORIGIN', 'http://localhost:3000');
  const nodeEnv = config.get<string>('NODE_ENV', 'development');

  // Toutes les routes sont préfixées par /api → GET /api/health, etc.
  app.setGlobalPrefix('api');

  // CORS pour le dashboard Next.js (credentials pour les cookies de refresh).
  app.enableCors({
    origin: corsOrigin,
    credentials: true,
  });

  // Validation globale des DTO :
  //  - whitelist : supprime les champs non déclarés dans le DTO,
  //  - forbidNonWhitelisted : rejette toute propriété inattendue,
  //  - transform : caste les types (string → number, etc.).
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Déclenche PrismaService.onModuleDestroy sur SIGINT / SIGTERM.
  app.enableShutdownHooks();

  // Documentation Swagger, exposée uniquement hors production.
  if (nodeEnv !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('MarocDisplay API')
      .setDescription('API du MVP MarocDisplay — digital signage cloud')
      .setVersion('0.1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  await app.listen(port);

  Logger.log(`API → http://localhost:${port}/api`, 'Bootstrap');
  if (nodeEnv !== 'production') {
    Logger.log(`Swagger → http://localhost:${port}/api/docs`, 'Bootstrap');
  }
}

void bootstrap();