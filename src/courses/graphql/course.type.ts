import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('Course')
export class CourseType {
  @Field(() => Int)
  id!: number;

  @Field()
  title!: string;

  @Field()
  level!: string;

  @Field(() => Int, { nullable: true })
  createdByUserId!: number | null;
}
