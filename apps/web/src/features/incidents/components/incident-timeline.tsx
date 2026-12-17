import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@incident/ui';
import { useState, type FormEvent } from 'react';
import { QueryError, Loading } from '@/components/query-status';
import { Timestamp } from '@/components/timestamp';
import { fieldErrors } from '@/lib/api-client';
import { useAddTimelineEntry, useTimeline } from '../incidents-queries';

/** Live timeline, newest first, with a note box for the scribe (FR-6.1, FR-6.3). */
export function IncidentTimeline({ incidentId }: { incidentId: string }) {
  const timeline = useTimeline(incidentId);
  const entries = timeline.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <Card className="min-w-0">
      <CardHeader className="flex-row items-center justify-between pb-4">
        <CardTitle className="text-base">Timeline</CardTitle>
        <span className="text-xs text-muted-foreground">Newest first</span>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <AddNoteForm incidentId={incidentId} />

        {timeline.isPending && <Loading />}
        {timeline.isError && (
          <QueryError error={timeline.error} onRetry={() => void timeline.refetch()} />
        )}

        <ul className="flex flex-col">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="grid grid-cols-[4.5rem_1fr] gap-3 border-b py-3 last:border-0"
            >
              <Timestamp
                iso={entry.occurredAt}
                format="time"
                className="text-sm tabular-nums text-muted-foreground"
              />
              <p
                className={
                  entry.type === 'system' ? 'text-sm text-muted-foreground' : 'text-sm font-medium'
                }
              >
                {entry.content}
              </p>
            </li>
          ))}
        </ul>

        {timeline.hasNextPage && (
          <Button
            variant="ghost"
            className="self-center"
            disabled={timeline.isFetchingNextPage}
            onClick={() => void timeline.fetchNextPage()}
          >
            {timeline.isFetchingNextPage ? 'Loading…' : 'Load earlier entries'}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function AddNoteForm({ incidentId }: { incidentId: string }) {
  const [content, setContent] = useState('');
  const add = useAddTimelineEntry(incidentId);
  const error = fieldErrors(add.error).content ?? (add.isError ? add.error.message : undefined);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    add.mutate({ content }, { onSuccess: () => setContent('') });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <label htmlFor="timeline-note" className="sr-only">
          Add a note to the timeline
        </label>
        <Input
          id="timeline-note"
          placeholder="Add a note to the timeline…"
          value={content}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'timeline-note-error' : undefined}
          onChange={(e) => setContent(e.target.value)}
        />
        <Button type="submit" disabled={add.isPending || !content.trim()}>
          Add
        </Button>
      </div>
      {error && (
        <p id="timeline-note-error" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
