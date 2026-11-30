<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Roles y propiedad de los cursos

Los usuarios tienen uno de estos tres roles: `admin`, `teacher` o `student`. Al registrarse, el usuario obtiene siempre el rol de `student`; la asignación de un rol distinto debe realizarse mediante un proceso administrativo autorizado. Los tokens de inicio de sesión incluyen el rol del usuario.

Al crear un curso, el sistema registra al usuario autenticado como su propietario. Los profesores pueden modificar sus propios cursos, los administradores pueden modificar cualquier curso y solo los administradores pueden eliminar cursos. Es posible que algunos cursos existentes no tengan un propietario; en tales casos, solo un administrador puede modificarlos.

La columna de rol tiene como valor predeterminado `student`, y la relación de propiedad de un curso admite valores nulos (`nullable`) para preservar los registros de cursos ya existentes. La sincronización del esquema mediante TypeORM solo está habilitada en el entorno de desarrollo; en el entorno de producción, es necesario realizar una migración de la base de datos para añadir la columna de tipo enumerado `users.role` y la clave foránea `courses.createdByUserId` (que permite valores nulos) antes de implementar este cambio.

## CORS, límites de solicitudes y seguridad de transporte

CORS permite que los clientes web autorizados lean respuestas desde el navegador; no es un mecanismo de autorización. JWT y los guards de roles siguen protegiendo las rutas sin importar el origen. Configura `CORS_ORIGINS` con una lista separada por comas de orígenes exactos, sin rutas ni barras finales. En desarrollo el valor predeterminado es `http://localhost:5173`.

La API limita las solicitudes a 20 por minuto por cliente y `POST /v1/auth/login` a cinco por minuto. Al superar el límite, responde `429 Too Many Requests`.

En producción, todo el tráfico debe usar HTTPS. TLS puede terminar en un proxy, balanceador o plataforma de alojamiento de confianza; en desarrollo local se permite `http://localhost`. 

## Registro y manejo de errores HTTP

El middleware registra método, ruta sin query string, estado y duración; no registra headers, credenciales ni cuerpos de solicitud. El interceptor global mide la duración del handler y no intercepta ni oculta errores. El filtro global devuelve `statusCode`, `path`, `timestamp` y `message`; los errores inesperados responden con un mensaje genérico, mientras que los detalles internos se limitan a un registro controlado del tipo de excepción, método, ruta y estado. Los IDs de curso se validan con `ParseIntPipe` y el `ValidationPipe` global conserva la validación de cuerpos y consultas.

## Pruebas

Ejecuta el conjunto unitario del caso de uso de actualización con:

```bash
npm test -- update-course
```

Las pruebas usan Arrange/Act/Assert y un repositorio falso de cursos. Cubren la actualización exitosa del propietario docente, el rechazo de otro docente, el acceso administrativo y el recurso inexistente; nunca se abre una conexión real a PostgreSQL.

## Integración continua

El workflow `Quality` se ejecuta en cada push y pull request. Instala las dependencias con `npm ci` a partir de `package-lock.json`, ejecuta Oxlint, pruebas unitarias, pruebas e2e y el build. Las pruebas e2e usan repositorios en memoria y configuración ficticia; no requieren una base PostgreSQL ni secretos de producción.

En pull requests también se ejecuta GitHub Dependency Review para evaluar los cambios de dependencias y bloquear vulnerabilidades nuevas de severidad alta o crítica. Habilita Dependency graph en la configuración del repositorio para que la revisión esté disponible. La auditoría es una señal para revisar y actualizar dependencias deliberadamente, no una justificación para subir versiones al azar.

## Documentación OpenAPI

La API usa versionado URI: los endpoints versionados de cursos, autenticación, estudiantes y matrículas usan el prefijo `/v1` (por ejemplo, `/v1/courses`). La ruta raíz `/` permanece neutral para comprobaciones de disponibilidad.

En desarrollo, Swagger UI está disponible en `/docs` y el documento OpenAPI en `/docs-json`; sus rutas incluyen el prefijo de versión, como `/v1/courses`. En otros entornos no se monta la interfaz. La documentación de cursos incluye los DTO y parámetros de consulta, los formatos de respuesta y errores, y los requisitos JWT Bearer en rutas protegidas. Mantén las anotaciones sincronizadas con los DTO, guards y filtro global al cambiar el contrato HTTP.

## GraphQL: consulta de cursos

La API expone `POST /graphql` con una consulta pública para leer un curso existente por ID, reutilizando `CoursesService.findOne`:

```graphql
query CourseById($id: Int!) {
  course(id: $id) {
    id
    title
    level
    createdByUserId
  }
}
```

En PowerShell, envía la consulta con un ID de curso existente:

```powershell
curl.exe -X POST http://localhost:3000/graphql `
  -H "Content-Type: application/json" `
  -d '{"query":"query CourseById($id: Int!) { course(id: $id) { id title level createdByUserId } }","variables":{"id":1}}'
```

La prueba e2e `returns an existing course through the GraphQL query` ejecuta esa operación contra el servidor NestJS y un repositorio en memoria, sin conectarse a PostgreSQL. Para reproducir la evidencia, ejecuta `npm run test:e2e`; la respuesta contiene el curso sembrado en la prueba y verifica que el resolver llama al servicio existente.

## Colección Postman

Importa [`postman/coursehub-v1.postman_collection.json`](./postman/coursehub-v1.postman_collection.json) y ejecuta la colección en orden contra una instancia local iniciada con `npm run start:dev`. La variable `baseUrl` usa `http://localhost:3000` por defecto. El primer request genera un correo `example.test` y una contraseña aleatorios para practicar registro; el login guarda el JWT en la variable `token`. Los requests siguientes leen, crean y actualizan un curso, y finalmente comprueban que el rol `student` recibe `403` al intentar borrarlo.

Usa una base de datos local desechable: la colección crea una cuenta y un curso de práctica y no los elimina. No guarda credenciales reales ni tokens en el archivo; las variables generadas viven en Postman.

## Contenedor Docker

Construye la imagen multietapa desde la raíz del repositorio:

```bash
docker buildx build --load -t coursehub-api:local .
```

La etapa de compilación produce `dist`; la etapa de ejecución contiene ese directorio y las dependencias de producción. `.dockerignore` excluye dependencias locales, artefactos generados, pruebas y archivos de entorno. La imagen no contiene archivos `.env`: proporciona la configuración al iniciar el contenedor.

Para una práctica local, crea `.env` a partir de `.env.example`, configura `DB_HOST=host.docker.internal` para acceder a PostgreSQL en el equipo anfitrión y usa credenciales y una base de datos desechables. No guardes ese archivo en el repositorio ni uses secretos reales en ejemplos o imágenes. Inicia el contenedor:

```bash
docker run --rm --name coursehub-api --env-file .env -p 3000:3000 coursehub-api:local
```

Comprueba la ruta raíz, que no requiere autenticación:

```bash
curl http://localhost:3000/
```

La aplicación requiere `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` y `JWT_SECRET` (mínimo 32 caracteres). `CORS_ORIGINS` es obligatorio en producción; `PORT` (predeterminado `3000`), `DB_PORT` (predeterminado `5432`), `NODE_ENV` y `JWT_EXPIRES_IN` también pueden configurarse. En producción, `DB_PASSWORD` no puede estar vacío y la sincronización automática del esquema está desactivada; prepara la base de datos mediante migraciones antes de desplegar.

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observer](https://observer.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
