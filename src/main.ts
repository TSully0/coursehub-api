import { ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module.js';
import { configureCors } from './config/cors.js';
import { configureOpenApi } from './config/openapi.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const config = app.get(ConfigService);
  app.enableVersioning({ type: VersioningType.URI });
  configureOpenApi(app, config.getOrThrow<string>('NODE_ENV'));
  configureCors(
    app,
    config.getOrThrow<string>('CORS_ORIGINS').split(',').map((origin) => origin.trim()),
  );
  app.use(json({ limit: '100kb' }));
  app.use(urlencoded({ extended: true, limit: '100kb' }));
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
  await app.listen(config.getOrThrow<number>('PORT'));
}
await bootstrap();