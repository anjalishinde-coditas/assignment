import { z } from 'zod';

export const TIMELINE_ENTRY_TYPES = ['system', 'chat', 'manual', 'alert'] as const;
export const timelineEntryTypeSchema = z.enum(TIMELINE_ENTRY_TYPES);
export type TimelineEntryType = z.infer<typeof timelineEntryTypeSchema>;

/** One timeline entry (FR-6.1). */
export const timelineEntrySchema = z.object({
  id: z.string().uuid(),
  occurredAt: z.string().datetime(),
  type: timelineEntryTypeSchema,
  content: z.string(),
});
export type TimelineEntry = z.infer<typeof timelineEntrySchema>;

/** A page of entries, newest first. Pass nextCursor back as `cursor` (NFR-4). */
export const timelinePageSchema = z.object({
  items: z.array(timelineEntrySchema),
  nextCursor: z.string().uuid().nullable(),
});
export type TimelinePage = z.infer<typeof timelinePageSchema>;

export const TIMELINE_PAGE_SIZE = 50;

export const timelineQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
});

/** POST /incidents/:id/timeline: a scribe's note, optionally back-dated (FR-6.3). */
export const createTimelineEntrySchema = z.object({
  content: z.string().trim().min(1, 'Write a note first').max(5000),
  occurredAt: z.string().datetime().optional(),
});
export type CreateTimelineEntryInput = z.infer<typeof createTimelineEntrySchema>;
