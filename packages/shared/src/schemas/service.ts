import { z } from 'zod';
import { serviceStatusSchema } from '../enums';

/** A service in the catalogue (FR-1.4), as the API returns it. */
export const serviceSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  status: serviceStatusSchema,
});
export type Service = z.infer<typeof serviceSchema>;

export const serviceListSchema = z.array(serviceSchema);
