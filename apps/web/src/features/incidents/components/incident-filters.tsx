import { OPEN_STATUSES, SEVERITIES, type IncidentListQuery } from '@incident/shared';
import { Label, Select } from '@incident/ui';
import { type ChangeEvent } from 'react';
import { useServices } from '@/features/services/services-api';
import { STATUS_LABEL } from '../labels';

interface IncidentFiltersProps {
  value: IncidentListQuery;
  onChange: (next: IncidentListQuery) => void;
}

/** Dashboard filters (FR-3.3). Team filter joins when teams own services (M1). */
export function IncidentFilters({ value, onChange }: IncidentFiltersProps) {
  const services = useServices();
  const set = (key: keyof IncidentListQuery) => (e: ChangeEvent<HTMLSelectElement>) =>
    onChange({ ...value, [key]: e.target.value || undefined });

  return (
    <form
      aria-label="Filter incidents"
      className="flex flex-wrap gap-3"
      onSubmit={(e) => e.preventDefault()}
    >
      <div className="flex w-full flex-col gap-1.5 sm:w-44">
        <Label htmlFor="filter-severity">Severity</Label>
        <Select id="filter-severity" value={value.severity ?? ''} onChange={set('severity')}>
          <option value="">All severities</option>
          {SEVERITIES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </div>

      <div className="flex w-full flex-col gap-1.5 sm:w-44">
        <Label htmlFor="filter-service">Service</Label>
        <Select id="filter-service" value={value.serviceId ?? ''} onChange={set('serviceId')}>
          <option value="">All services</option>
          {services.data?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex w-full flex-col gap-1.5 sm:w-44">
        <Label htmlFor="filter-status">Status</Label>
        <Select id="filter-status" value={value.status ?? ''} onChange={set('status')}>
          <option value="">All open</option>
          {OPEN_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </Select>
      </div>
    </form>
  );
}
