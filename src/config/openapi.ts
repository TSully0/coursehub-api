import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function configureOpenApi(
  app: INestApplication,
  environment: string,
): void {
  if (environment !== 'development') {
    return;
  }

  const config = new DocumentBuilder()
    .setTitle('CourseHub API')
    .setDescription('API para consultar y administrar cursos.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('docs', app, document);
}
