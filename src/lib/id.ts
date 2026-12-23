export function createId(): string {
  // randomUUID n'existe qu'en contexte sécurisé (HTTPS ou localhost).
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}
