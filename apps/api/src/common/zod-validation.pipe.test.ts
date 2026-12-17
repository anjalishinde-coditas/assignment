import { BadRequestException } from '@nestjs/common';
import { declareIncidentSchema, incidentListQuerySchema } from '@incident/shared';
import { describe, expect, it } from 'vitest';
import { ZodValidationPipe } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  it('returns the parsed value, with defaults and transforms applied', () => {
    const pipe = new ZodValidationPipe(incidentListQuerySchema);
    expect(pipe.transform({ open: 'false' })).toEqual({ open: false });
  });

  it('answers 400 with one readable message per field', () => {
    const pipe = new ZodValidationPipe(declareIncidentSchema);
    const error = (() => {
      try {
        pipe.transform({ title: 'a', severity: 'SEV1', serviceIds: [] });
      } catch (e) {
        return e;
      }
    })();

    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toEqual({
      message: 'Validation failed',
      issues: [
        { path: 'title', message: 'Give the incident a short title' },
        { path: 'serviceIds', message: 'Pick at least one affected service' },
      ],
    });
  });

  it('joins nested paths with dots', () => {
    const pipe = new ZodValidationPipe(declareIncidentSchema);
    try {
      pipe.transform({ title: 'Checkout down', severity: 'SEV1', serviceIds: ['nope'] });
      expect.unreachable();
    } catch (e) {
      const body = (e as BadRequestException).getResponse() as { issues: { path: string }[] };
      expect(body.issues[0]?.path).toBe('serviceIds.0');
    }
  });

  it('rejects a missing body', () => {
    const pipe = new ZodValidationPipe(declareIncidentSchema);
    expect(() => pipe.transform(undefined)).toThrow(BadRequestException);
  });
});
