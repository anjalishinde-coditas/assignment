import { Card } from '@incident/ui';
import { Link } from 'react-router';
import { DeclareIncidentForm } from '../components/declare-incident-form';

/** Declare screen (FR-1.1). Built phone-first: people declare from wherever they are (NFR-10). */
export function DeclareIncidentPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
      <Link to="/" className="text-sm font-medium text-primary hover:underline">
        ← Cancel
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">Declare incident</h1>
      <Card className="p-5 sm:p-6">
        <DeclareIncidentForm />
      </Card>
    </div>
  );
}
