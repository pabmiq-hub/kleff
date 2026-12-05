import { describe, expect, test } from 'bun:test';
import { inferHistoricalName, participantDisplayName, registrationName } from '../src/konektum/lib/participantNames';

describe('Konektum participant names', () => {
  test('explicit compound given names stay complete', () => {
    expect(participantDisplayName(registrationName('María José', 'López'))).toBe('María José L.');
    expect(participantDisplayName(registrationName('Camille Anne', 'Martin Dupont'))).toBe('Camille Anne M.');
  });
  test('surname particles are not used as initials', () => {
    expect(participantDisplayName(registrationName('Carlos', 'de la Torre'))).toBe('Carlos T.');
    expect(participantDisplayName('Carlos de la Torre')).toBe('Carlos T.');
  });
  test('known historical compound names and first surname are consistent', () => {
    expect(participantDisplayName('María José López García')).toBe('María José L.');
    expect(participantDisplayName('José Manuel García Pérez')).toBe('José Manuel G.');
    expect(inferHistoricalName('Alex Morgan').inferred).toBe(true);
  });
  test('both explicit parts are required and normalized', () => {
    expect(registrationName('  María   José ', ' López  García ')).toEqual({ first_name: 'María José', last_name: 'López García', name: 'María José López García' });
    expect(() => registrationName('Ana', ' ')).toThrow();
    expect(() => registrationName('', 'García')).toThrow();
  });
  test('empty and single names are safe', () => {
    expect(participantDisplayName('')).toBe('');
    expect(participantDisplayName('Madonna')).toBe('Madonna');
  });
  test('safe labels preserve explicit compound names on repeated formatting', () => {
    const label = participantDisplayName(registrationName('Camille Anne', 'Martin'));
    expect(participantDisplayName(label)).toBe('Camille Anne M.');
  });
});