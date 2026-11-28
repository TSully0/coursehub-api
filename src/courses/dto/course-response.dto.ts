import { ApiProperty } from '@nestjs/swagger';

export class CourseResponseDto {
  @ApiProperty({ example: 7 })
  id: number;

  @ApiProperty({ example: 'NestJS avanzado' })
  title: string;

  @ApiProperty({
    enum: ['beginner', 'intermediate', 'advanced'],
    example: 'intermediate',
  })
  level: string;

  @ApiProperty({
    example: 4,
    nullable: true,
    description: 'ID del usuario creador; puede ser nulo en cursos existentes.',
  })
  createdByUserId: number | null;
}

export class CoursesPaginationMetaDto {
  @ApiProperty({ example: 24 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  limit: number;

  @ApiProperty({ example: 3 })
  totalPages: number;
}

export class CoursesListResponseDto {
  @ApiProperty({ type: [CourseResponseDto] })
  items: CourseResponseDto[];

  @ApiProperty({ type: CoursesPaginationMetaDto })
  meta: CoursesPaginationMetaDto;
}

export class HttpErrorResponseDto {
  @ApiProperty({ example: 404 })
  statusCode: number;

  @ApiProperty({ example: '/courses/999' })
  path: string;

  @ApiProperty({ example: '2026-11-28T23:00:00.000Z', format: 'date-time' })
  timestamp: string;

  @ApiProperty({
    oneOf: [
      { type: 'string', example: 'Internal server error' },
      {
        type: 'object',
        additionalProperties: true,
        example: {
          statusCode: 404,
          message: 'Course 999 not found',
          error: 'Not Found',
        },
      },
    ],
    description:
      'Mensaje de error HTTP. Los errores 500 siempre se muestran de forma genérica.',
  })
  message: string | Record<string, unknown>;
}
