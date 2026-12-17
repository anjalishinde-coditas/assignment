import { type Severity } from '@incident/shared';
import { Badge, type BadgeProps } from '@incident/ui';

const VARIANT: Record<Severity, BadgeProps['variant']> = {
  SEV1: 'destructive',
  SEV2: 'warning',
  SEV3: 'secondary',
  SEV4: 'secondary',
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <Badge variant={VARIANT[severity]}>{severity}</Badge>;
}
