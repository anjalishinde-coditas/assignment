import { BadRequestException, type PipeTransform } from '@nestjs/common';
import { type ZodType, type ZodTypeDef } from 'zod';

/**
 * Validates a body or query against a schema from @incident/shared, so the API and
 * web app check input with the same rules. Answers 400 with one message per field.
 */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T, ZodTypeDef, unknown>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException({
        message: 'Validation failed',
        issues: result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    }
    return result.data;
  }
}
