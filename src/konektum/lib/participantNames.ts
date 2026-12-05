/** Shared display policy; historical names are inferred, never rewritten. */
export interface ParticipantName {
  name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
}
const particles = new Set(['de', 'del', 'la', 'las', 'los', 'da', 'das', 'do', 'dos', 'van', 'von', 'der', 'den', 'di', 'du', 'le']);
const compounds = new Set([
  'maría josé', 'maria jose', 'maría del carmen', 'maria del carmen', 'maría carmen', 'maria carmen',
  'mª carmen', 'm. carmen', 'maría dolores', 'maria dolores', 'maría teresa', 'maria teresa',
  'maría del mar', 'maria del mar', 'maría luisa', 'maria luisa', 'maría jesús', 'maria jesus',
  'juan carlos', 'juan josé', 'juan jose', 'juan manuel', 'josé manuel', 'jose manuel',
  'josé luis', 'jose luis', 'josé antonio', 'jose antonio', 'josé maría', 'jose maria',
  'miguel ángel', 'miguel angel', 'ana maría', 'ana maria', 'anna maria', 'pere joan', 'joan carles',
]);
export function cleanName(value: string): string {
  return value.trim().replace(/\s+/gu, ' ');
}
export function inferHistoricalName(fullName: string) {
  const words = cleanName(fullName).split(' ').filter(Boolean);
  let boundary = 1;
  for (let length = Math.min(4, words.length - 1); length >= 2; length--) {
    if (compounds.has(words.slice(0, length).join(' ').toLocaleLowerCase('es'))) {
      boundary = length;
      break;
    }
  }
  return { first_name: words.slice(0, boundary).join(' '), last_name: words.slice(boundary).join(' '), inferred: true };
}
export function participantDisplayName(input: string | ParticipantName): string {
  // Server game contexts may already contain the safe label, not the original name.
  if (typeof input === 'string' && /\s\p{L}\.$/u.test(cleanName(input))) return cleanName(input);
  const source = typeof input === 'string' ? { name: input } : input;
  const parts = source.first_name?.trim()
    ? { first_name: cleanName(source.first_name), last_name: cleanName(source.last_name ?? '') }
    : inferHistoricalName(source.name ?? '');
  const surname = parts.last_name.split(' ').find(word => word && !particles.has(word.toLocaleLowerCase('es')));
  const initial = surname ? Array.from(surname)[0]?.toLocaleUpperCase('es') : undefined;
  return [parts.first_name, initial ? `${initial}.` : ''].filter(Boolean).join(' ');
}
export function registrationName(firstName: string, lastName: string) {
  const first_name = cleanName(firstName);
  const last_name = cleanName(lastName);
  if (!first_name || !last_name || first_name.length > 100 || last_name.length > 150) {
    throw new Error('Completa el nombre y los apellidos');
  }
  return { first_name, last_name, name: `${first_name} ${last_name}` };
}