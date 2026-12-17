import {
  declareIncidentSchema,
  SEVERITIES,
  UPDATE_CADENCE_MINUTES,
  type Severity,
} from '@incident/shared';
import { Button, cn, FieldError, Input, Label } from '@incident/ui';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useServices } from '@/features/services/services-api';
import { fieldErrors } from '@/lib/api-client';
import { SEVERITY_DESCRIPTION } from '../labels';
import { useDeclareIncident } from '../incidents-queries';

function severityHint(severity: Severity): string {
  const minutes = UPDATE_CADENCE_MINUTES[severity];
  return minutes
    ? `${severity} asks for a status update every ${minutes} minutes.`
    : `${severity} is tracked without update reminders.`;
}

export function DeclareIncidentForm() {
  const navigate = useNavigate();
  const services = useServices();
  const declare = useDeclareIncident();

  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState<Severity>('SEV2');
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [isPrivate, setIsPrivate] = useState(false);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const errors = { ...fieldErrors(declare.error), ...clientErrors };

  function toggleService(id: string) {
    setServiceIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const input = { title, severity, serviceIds, isPrivate };
    // Same schema the API uses, so most mistakes show without a round trip.
    const check = declareIncidentSchema.safeParse(input);
    if (!check.success) {
      setClientErrors(
        Object.fromEntries(check.error.issues.map((i) => [i.path.join('.'), i.message])),
      );
      return;
    }
    setClientErrors({});
    declare.mutate(input, { onSuccess: (incident) => navigate(`/incidents/${incident.id}`) });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">What is happening?</Label>
        <Input
          id="title"
          className="h-12 text-base"
          placeholder="e.g. Checkout requests failing"
          value={title}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? 'title-error' : undefined}
          onChange={(e) => setTitle(e.target.value)}
        />
        <FieldError id="title-error">{errors.title}</FieldError>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Severity</legend>
        {SEVERITIES.map((s) => (
          <label
            key={s}
            className={cn(
              'flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              severity === s ? 'border-2 border-primary bg-primary/5' : 'border-input',
            )}
          >
            <input
              type="radio"
              name="severity"
              value={s}
              checked={severity === s}
              onChange={() => setSeverity(s)}
              className="sr-only"
            />
            <span className="w-12 font-bold">{s}</span>
            <span className="text-sm text-muted-foreground">{SEVERITY_DESCRIPTION[s]}</span>
          </label>
        ))}
        <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
          {severityHint(severity)}
        </p>
      </fieldset>

      <fieldset
        className="flex flex-col gap-2"
        aria-describedby={errors.serviceIds ? 'services-error' : undefined}
      >
        <legend className="mb-2 text-sm font-medium">Affected services</legend>
        {services.isPending && <p className="text-sm text-muted-foreground">Loading services…</p>}
        {services.isError && (
          <p className="text-sm text-destructive">Could not load services. Reload to try again.</p>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          {services.data?.map((s) => (
            <label key={s.id} className="flex min-h-11 items-center gap-3 rounded-lg border px-3">
              <input
                type="checkbox"
                className="size-4"
                checked={serviceIds.includes(s.id)}
                onChange={() => toggleService(s.id)}
              />
              <span className="text-sm">{s.name}</span>
            </label>
          ))}
        </div>
        <FieldError id="services-error">{errors.serviceIds}</FieldError>
      </fieldset>

      <label className="flex items-center gap-3 text-sm text-muted-foreground">
        <input
          type="checkbox"
          className="size-4"
          checked={isPrivate}
          onChange={(e) => setIsPrivate(e.target.checked)}
        />
        Mark as private
      </label>

      {declare.isError && !Object.keys(fieldErrors(declare.error)).length && (
        <p role="alert" className="text-sm text-destructive">
          {declare.error.message}
        </p>
      )}

      <Button
        type="submit"
        variant="destructive"
        size="lg"
        className="h-12 text-base"
        disabled={declare.isPending}
      >
        {declare.isPending ? 'Declaring…' : 'Declare incident'}
      </Button>
    </form>
  );
}
