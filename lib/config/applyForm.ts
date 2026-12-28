import { validateIntakeValue, type IntakeFormField } from './intakeFields';

/** Everything wrong with an application, by field, in the order the form shows it. */
export function applicationErrors(
  form: Record<string, string>,
  { level, needsLevel, fields, isPhone }: {
    level: string;
    needsLevel: boolean;
    fields: IntakeFormField[];
    /** The strict per-country phone check. */
    isPhone: (value: string) => boolean;
  },
): Record<string, string> {
  const errors: Record<string, string> = {};
  const value = (key: string) => (form[key] || '').trim();

  if (!value('firstName')) errors.firstName = 'Enter your first name';
  if (!value('lastName')) errors.lastName = 'Enter your last name';
  const email = value('email') ? validateIntakeValue({ key: 'email', type: 'email' }, value('email')) : 'Enter your email';
  if (email) errors.email = email;
  if (needsLevel && !level) errors.level = 'Choose your level';

  for (const field of fields) {
    const answer = value(field.key);
    const wrong = !answer
      ? field.required && 'This one is required'
      : validateIntakeValue(field, answer) || (field.type === 'phone' && !isPhone(answer) && 'Enter a valid phone number');
    if (wrong) errors[field.key] = wrong;
  }
  return errors;
}
