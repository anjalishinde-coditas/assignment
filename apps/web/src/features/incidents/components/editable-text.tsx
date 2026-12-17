import { Button, Textarea } from '@incident/ui';
import { useId, useState } from 'react';

interface EditableTextProps {
  label: string;
  value: string | null;
  placeholder: string;
  saving: boolean;
  onSave: (value: string | null) => Promise<unknown>;
}

/** A labelled text block with in-place editing, for impact and hypothesis (FR-3.1). */
export function EditableText({ label, value, placeholder, saving, onSave }: EditableTextProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const editing = draft !== null;

  async function save() {
    await onSave(draft?.trim() ? draft.trim() : null);
    setDraft(null);
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-lg bg-muted/50 p-4">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
        >
          {label}
        </label>
        {!editing && (
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0"
            onClick={() => setDraft(value ?? '')}
          >
            Edit<span className="sr-only"> {label.toLowerCase()}</span>
          </Button>
        )}
      </div>

      {editing ? (
        <>
          <Textarea id={id} value={draft} autoFocus onChange={(e) => setDraft(e.target.value)} />
          <div className="flex gap-2">
            <Button size="sm" disabled={saving} onClick={() => void save()}>
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>
              Cancel
            </Button>
          </div>
        </>
      ) : (
        <p className={value ? 'text-sm leading-relaxed' : 'text-sm text-muted-foreground'}>
          {value ?? placeholder}
        </p>
      )}
    </div>
  );
}
