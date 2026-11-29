import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type.js';
import { UserRole } from '../users/user-role.enum.js';
import { CoursesService } from './courses.service.js';
import {
  CoursesQueryDto,
  CreateCourseDto,
  UpdateCourseDto,
} from './dto/courses.dto.js';
import { UpdateCourseUseCase } from './use-cases/update-course.use-case.js';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  CourseResponseDto,
  CoursesListResponseDto,
  HttpErrorResponseDto,
} from './dto/course-response.dto.js';

type RequestWithUser = Request & { user: AuthenticatedUser };

@ApiTags('courses')
@Controller({ path: 'courses', version: '1' })
export class CoursesController {
  constructor(
    private readonly coursesService: CoursesService,
    private readonly updateCourse: UpdateCourseUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar cursos paginados' })
  @ApiOkResponse({ type: CoursesListResponseDto })
  @ApiResponse({
    status: 400,
    type: HttpErrorResponseDto,
    description: 'Parámetros de consulta inválidos.',
  })
  @ApiQuery({
    name: 'level',
    required: false,
    type: String,
    example: 'advanced',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    minimum: 1,
    default: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    minimum: 1,
    maximum: 50,
    default: 10,
  })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    enum: ['id', 'title', 'level'],
    default: 'id',
  })
  @ApiQuery({
    name: 'order',
    required: false,
    enum: ['ASC', 'DESC'],
    default: 'ASC',
  })
  findAll(@Query() query: CoursesQueryDto) {
    return this.coursesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un curso por ID' })
  @ApiOkResponse({ type: CourseResponseDto })
  @ApiResponse({
    status: 400,
    type: HttpErrorResponseDto,
    description: 'El ID debe ser un entero.',
  })
  @ApiNotFoundResponse({
    type: HttpErrorResponseDto,
    description: 'El curso no existe.',
  })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear un curso como usuario autenticado' })
  @ApiCreatedResponse({ type: CourseResponseDto })
  @ApiResponse({
    status: 400,
    type: HttpErrorResponseDto,
    description: 'El cuerpo no cumple el DTO.',
  })
  @ApiUnauthorizedResponse({
    type: HttpErrorResponseDto,
    description: 'Falta un JWT válido.',
  })
  create(
    @Body() createCourseDto: CreateCourseDto,
    @Req() request: RequestWithUser,
  ) {
    return this.coursesService.create(createCourseDto, request.user);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar un curso propio o administrado' })
  @ApiOkResponse({ type: CourseResponseDto })
  @ApiResponse({
    status: 400,
    type: HttpErrorResponseDto,
    description: 'El ID o el cuerpo no son válidos.',
  })
  @ApiUnauthorizedResponse({
    type: HttpErrorResponseDto,
    description: 'Falta un JWT válido.',
  })
  @ApiForbiddenResponse({
    type: HttpErrorResponseDto,
    description: 'El usuario no es propietario ni administrador.',
  })
  @ApiNotFoundResponse({
    type: HttpErrorResponseDto,
    description: 'El curso no existe.',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCourseDto,
    @Req() request: RequestWithUser,
  ) {
    return this.updateCourse.execute(id, body, request.user);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar un curso (solo administradores)' })
  @ApiOkResponse({ type: CourseResponseDto })
  @ApiResponse({
    status: 400,
    type: HttpErrorResponseDto,
    description: 'El ID debe ser un entero.',
  })
  @ApiUnauthorizedResponse({
    type: HttpErrorResponseDto,
    description: 'Falta un JWT válido.',
  })
  @ApiForbiddenResponse({
    type: HttpErrorResponseDto,
    description: 'Se requiere el rol admin.',
  })
  @ApiNotFoundResponse({
    type: HttpErrorResponseDto,
    description: 'El curso no existe.',
  })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.remove(id);
  }
}
