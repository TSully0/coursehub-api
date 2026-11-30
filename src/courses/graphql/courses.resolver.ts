import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { CoursesService } from '../courses.service.js';
import { CourseType } from './course.type.js';

@Resolver(() => CourseType)
export class CoursesResolver {
  constructor(private readonly coursesService: CoursesService) {}

  @Query(() => CourseType)
  course(@Args('id', { type: () => Int }) id: number) {
    return this.coursesService.findOne(id);
  }
}
