import { Input } from '@/konektum/ui/input';
import { Label } from '@/konektum/ui/label';
import { FieldError } from '@/konektum/ui/field-error';
import { errorInputClass, fieldErrorMessage } from '@/konektum/lib/formErrors';

interface Props {
  lang: 'es' | 'en';
  firstName: string;
  lastName: string;
  onFirstNameChange: (value: string) => void;
  onLastNameChange: (value: string) => void;
  firstError?: boolean;
  lastError?: boolean;
  required?: boolean;
  idPrefix?: string;
}

export default function ParticipantNameFields({ lang, firstName, lastName, onFirstNameChange, onLastNameChange, firstError = false, lastError = false, required = true, idPrefix = 'participant' }: Props) {
  const fields = [
    { id: 'first-name', label: lang === 'en' ? 'First name' : 'Nombre', value: firstName, change: onFirstNameChange, error: firstError, autocomplete: 'given-name', maxLength: 100 },
    { id: 'last-name', label: lang === 'en' ? 'Surname(s)' : 'Apellidos', value: lastName, change: onLastNameChange, error: lastError, autocomplete: 'family-name', maxLength: 150 },
  ];
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
    {fields.map(field => <div key={field.id} className="space-y-2 min-w-0" data-field-error={field.error ? 'true' : undefined}>
      <Label htmlFor={`${idPrefix}-${field.id}`} className={field.error ? 'text-destructive' : undefined}>{field.label}{required ? ' *' : ''}</Label>
      <Input id={`${idPrefix}-${field.id}`} autoComplete={field.autocomplete} maxLength={field.maxLength} value={field.value} onChange={e => field.change(e.target.value)} required={required} aria-invalid={field.error} className={field.error ? errorInputClass : undefined} />
      <FieldError show={field.error} message={fieldErrorMessage(lang)} />
    </div>)}
  </div>;
}