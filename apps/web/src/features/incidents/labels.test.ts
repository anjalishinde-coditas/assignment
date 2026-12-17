import { INCIDENT_STATUSES, SERVICE_STATUSES, SEVERITIES } from '@incident/shared';
import { describe, expect, it } from 'vitest';
import { incidentRef, SERVICE_STATUS_LABEL, SEVERITY_DESCRIPTION, STATUS_LABEL } from './labels';

describe('incident labels', () => {
  it('formats incident numbers as INC-n', () => {
    expect(incidentRef(142)).toBe('INC-142');
    expect(incidentRef(1)).toBe('INC-1');
  });

  it('has a non-empty label for every status, service status and severity', () => {
    for (const s of INCIDENT_STATUSES) expect(STATUS_LABEL[s]).toBeTruthy();
    for (const s of SERVICE_STATUSES) expect(SERVICE_STATUS_LABEL[s]).toBeTruthy();
    for (const s of SEVERITIES) expect(SEVERITY_DESCRIPTION[s]).toBeTruthy();
  });
});
