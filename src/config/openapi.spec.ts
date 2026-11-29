import { INestApplication, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { CoursesController } from '../courses/courses.controller.js';
import { CoursesService } from '../courses/courses.service.js';
import { UpdateCourseUseCase } from '../courses/use-cases/update-course.use-case.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { configureOpenApi } from './openapi.js';

describe('OpenAPI setup', () => {
  let app: INestApplication;

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('documents course DTOs, query parameters, bearer security, and error responses in development', async () => {
    const builder = Test.createTestingModule({
      controllers: [CoursesController],
      providers: [
        { provide: CoursesService, useValue: {} },
        { provide: UpdateCourseUseCase, useValue: {} },
      ],
    });
    const module = await builder
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = module.createNestApplication();
    app.enableVersioning({ type: VersioningType.URI });
    configureOpenApi(app, 'development');
    await app.init();

    const response = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);
    const document = response.body;

    expect(document.info).toMatchObject({
      title: 'CourseHub API',
      version: '1.0',
    });
    expect(document.paths['/courses']).toBeUndefined();
    expect(document.components.securitySchemes.bearer).toMatchObject({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    });
    expect(document.paths['/v1/courses'].get.parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'page', in: 'query' }),
        expect.objectContaining({ name: 'limit', in: 'query' }),
      ]),
    );
    expect(document.paths['/v1/courses'].post.security).toEqual([{ bearer: [] }]);
    expect(document.paths['/v1/courses'].post.responses['401']).toBeDefined();
    expect(
      document.paths['/v1/courses/{id}'].patch.responses['403'],
    ).toBeDefined();
    expect(
      document.paths['/v1/courses/{id}'].delete.responses['403'],
    ).toBeDefined();
    expect(
      document.paths['/v1/courses'].post.requestBody.content['application/json']
        .schema,
    ).toMatchObject({ $ref: '#/components/schemas/CreateCourseDto' });
    expect(
      document.components.schemas.CourseResponseDto.properties.createdByUserId,
    ).toMatchObject({ nullable: true });
  });

  it('does not expose the Swagger UI outside development', async () => {
    const builder = Test.createTestingModule({
      controllers: [CoursesController],
      providers: [
        { provide: CoursesService, useValue: {} },
        { provide: UpdateCourseUseCase, useValue: {} },
      ],
    });
    const module = await builder
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = module.createNestApplication();
    app.enableVersioning({ type: VersioningType.URI });
    configureOpenApi(app, 'test');
    await app.init();

    await request(app.getHttpServer()).get('/docs').expect(404);
    await request(app.getHttpServer()).get('/docs-json').expect(404);
  });
});
