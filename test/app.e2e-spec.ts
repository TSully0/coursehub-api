import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { getDataSourceToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureCors } from '../src/config/cors.js';
import { Course } from '../src/courses/entities/courses.entity.js';
import { User } from '../src/users/entities/user.entity.js';
import { UserRole } from '../src/users/user-role.enum.js';
import { Enrollment } from '../src/enrollments/entities/enrollments.entity.js';
import { Student } from '../src/students/entities/student.entity.js';

const testEnvironment = {
  NODE_ENV: 'test',
  CORS_ORIGINS: 'http://localhost:5173',
  DB_HOST: '127.0.0.1',
  DB_PORT: '1',
  DB_NAME: 'coursehub_test_only',
  DB_USER: 'coursehub_e2e',
  DB_PASSWORD: 'e2e-placeholder-not-a-credential',
  JWT_SECRET: 'e2e-only-secret-that-is-never-used-outside-tests',
  JWT_EXPIRES_IN: '15m',
} as const;

const previousEnvironment = Object.fromEntries(
  Object.keys(testEnvironment).map((key) => [key, process.env[key]]),
);

for (const [key, value] of Object.entries(testEnvironment)) {
  process.env[key] = value;
}

describe('Course HTTP API (e2e)', () => {
  let app: INestApplication;
  let AppModule: typeof import('../src/app.module.js').AppModule;
  let courses: Course[];
  let users: User[];
  let courseRepository: ReturnType<typeof createCourseRepository>;
  let userRepository: ReturnType<typeof createUserRepository>;
  beforeAll(async () => {
    ({ AppModule } = await import('../src/app.module.js'));
  }, 30_000);

  beforeEach(async () => {
    courses = [
      {
        id: 1,
        title: 'E2E fixture course',
        level: 'beginner',
        createdByUserId: 7,
      } as Course,
    ];
    users = [];

    courseRepository = createCourseRepository(() => courses);
    userRepository = createUserRepository(() => users);
    const testingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(getDataSourceToken())
      .useValue(
        createTestDataSource(
          () => courseRepository,
          () => userRepository,
        ),
      )
      .compile();

    app = testingModule.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    app.enableVersioning({ type: VersioningType.URI });
    configureCors(app, [testEnvironment.CORS_ORIGINS]);
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  afterAll(async () => {
    for (const [key, value] of Object.entries(previousEnvironment)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });

  it('returns the seeded course list over HTTP', async () => {
    await request(app.getHttpServer()).get('/courses').expect(404);
    await request(app.getHttpServer()).get('/').expect(200);

    const response = await request(app.getHttpServer())
      .get('/v1/courses')
      .expect(200);

    expect(response.body.items).toEqual([
      expect.objectContaining({
        id: 1,
        title: 'E2E fixture course',
        level: 'beginner',
      }),
    ]);
    expect(response.body.meta).toMatchObject({
      total: 1,
      page: 1,
      limit: 10,
    });
  });

  it('returns an existing course through the GraphQL query', async () => {
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({
        query:
          'query CourseById($id: Int!) { course(id: $id) { id title level createdByUserId } }',
        variables: { id: 1 },
      })
      .expect(200);

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.course).toEqual({
      id: 1,
      title: 'E2E fixture course',
      level: 'beginner',
      createdByUserId: 7,
    });
    expect(courseRepository.findOneBy).toHaveBeenCalledWith({ id: 1 });
  });

  it('returns a GraphQL error when the requested course does not exist', async () => {
    courseRepository.findOneBy.mockResolvedValueOnce(null);

    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({
        query: 'query CourseById($id: Int!) { course(id: $id) { id title } }',
        variables: { id: 999 },
      })
      .expect(200);

    expect(response.body.errors[0].message).toBe('Course 999 not found');
  });

  it('hides unexpected internal errors in GraphQL responses', async () => {
    courseRepository.findOneBy.mockRejectedValueOnce(
      new Error('sensitive database details'),
    );

    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({
        query: 'query CourseById($id: Int!) { course(id: $id) { id title } }',
        variables: { id: 1 },
      })
      .expect(200);

    expect(response.body.errors[0].message).toBe('Internal server error');
    expect(JSON.stringify(response.body)).not.toContain(
      'sensitive database details',
    );
  });

  it('creates a course for an authenticated teacher and persists it for subsequent reads', async () => {
    const token = app.get(JwtService).sign({
      sub: 7,
      email: 'teacher@example.test',
      role: UserRole.TEACHER,
    });

    const created = await request(app.getHttpServer())
      .post('/v1/courses')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Created through HTTP', level: 'intermediate' })
      .expect(201);

    expect(created.body).toMatchObject({
      id: 2,
      title: 'Created through HTTP',
      level: 'intermediate',
      createdByUserId: 7,
    });
    expect(courseRepository.save).toHaveBeenCalledTimes(1);

    const listed = await request(app.getHttpServer())
      .get('/v1/courses')
      .expect(200);
    expect(listed.body.items).toHaveLength(2);
    expect(listed.body.items[1]).toMatchObject({
      id: 2,
      title: 'Created through HTTP',
      createdByUserId: 7,
    });
  });

  it('registers, logs in, and reads the authenticated profile through v1 routes', async () => {
    const credentials = {
      email: 'e2e-auth@example.test',
      password: 'practice-password-123',
    };

    await request(app.getHttpServer())
      .post('/v1/auth/register')
      .send(credentials)
      .expect(201)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          email: credentials.email,
          role: UserRole.STUDENT,
        });
      });

    const login = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send(credentials)
      .expect(200);
    expect(login.body.accessToken).toEqual(expect.any(String));

    await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200)
      .expect({
        id: 1,
        email: credentials.email,
        role: UserRole.STUDENT,
      });
  });

  it('rejects course creation without a token', async () => {
    await request(app.getHttpServer())
      .post('/v1/courses')
      .send({ title: 'Unauthenticated course', level: 'beginner' })
      .expect(401);

    expect(courseRepository.save).not.toHaveBeenCalled();
    expect(courses).toHaveLength(1);
  });

  it('denies a teacher access to the administrator-only delete route', async () => {
    const token = app.get(JwtService).sign({
      sub: 7,
      email: 'teacher@example.test',
      role: UserRole.TEACHER,
    });

    await request(app.getHttpServer())
      .delete('/v1/courses/1')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);

    expect(courseRepository.remove).not.toHaveBeenCalled();
    expect(courses).toHaveLength(1);
  });
});

function createCourseRepository(getCourses: () => Course[]) {
  return {
    findAndCount: vi.fn(
      async ({ skip = 0, take = 10 }: { skip?: number; take?: number }) => {
        const allCourses = getCourses();
        return [
          allCourses.slice(skip, skip + take),
          allCourses.length,
        ] as const;
      },
    ),
    create: vi.fn(
      (course: { title: string; level: string; createdBy?: { id: number } }) =>
        ({ ...course }) as Course,
    ),
    save: vi.fn(async (course: Course) => {
      const savedCourse = {
        ...course,
        id: course.id ?? getCourses().length + 1,
        createdByUserId: course.createdBy?.id ?? null,
      };
      getCourses().push(savedCourse as Course);
      return savedCourse as Course;
    }),
    findOneBy: vi.fn(async ({ id }: { id: number }) => {
      return getCourses().find((course) => course.id === id) ?? null;
    }),
    remove: vi.fn(async (course: Course) => {
      const index = getCourses().findIndex(({ id }) => id === course.id);
      if (index >= 0) {
        getCourses().splice(index, 1);
      }
      return course;
    }),
  };
}

function createUserRepository(getUsers: () => User[]) {
  let queryEmail = '';
  const queryBuilder = {
    addSelect: vi.fn(),
    where: vi.fn(),
    getOne: vi.fn(),
  };
  queryBuilder.addSelect.mockReturnValue(queryBuilder);
  queryBuilder.where.mockImplementation(
    (_query: string, parameters: { email: string }) => {
      queryEmail = parameters.email;
      return queryBuilder;
    },
  );
  queryBuilder.getOne.mockImplementation(async () => {
    return getUsers().find((user) => user.email === queryEmail) ?? null;
  });

  return {
    findOneBy: vi.fn(async ({ email }: { email: string }) => {
      return getUsers().find((user) => user.email === email) ?? null;
    }),
    create: vi.fn((user: Partial<User>) => ({ ...user }) as User),
    save: vi.fn(async (user: User) => {
      const savedUser = {
        ...user,
        id: user.id ?? getUsers().length + 1,
        role: user.role ?? UserRole.STUDENT,
        createdAt: user.createdAt ?? new Date(),
      };
      getUsers().push(savedUser);
      return savedUser;
    }),
    createQueryBuilder: vi.fn(() => queryBuilder),
  };
}

function createTestDataSource(
  getCoursesRepository: () => ReturnType<typeof createCourseRepository>,
  getUsersRepository: () => ReturnType<typeof createUserRepository>,
) {
  const repositories = new Map<Function, object>([
    [Course, getCoursesRepository()],
    [User, getUsersRepository()],
    [Student, {}],
    [Enrollment, {}],
  ]);
  const getRepository = (entity: Function) => {
    const repository = repositories.get(entity);
    if (!repository) {
      throw new Error(`No in-memory repository configured for ${entity.name}`);
    }
    return repository;
  };

  return {
    manager: { getRepository },
    getRepository,
    isInitialized: false,
    entityMetadatas: [],
    options: { type: 'postgres' },
  };
}
