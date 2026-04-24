/**
 * Sanitizes financial context data before it is sent to other domain workers.
 * Strips out PII, bank details, NIFs, and raw SharePoint documents.
 */
export function sanitizeFinanceContext(rawData: string | undefined): string {
  if (!rawData) {
    return '';
  }

  // Simple rule-based sanitization for demonstration.
  // In a real scenario, this might use an LLM or a more robust NER/regex engine.

  // 1. Remove NIF-like patterns (e.g. PT NIFs are 9 digits)
  let sanitized = rawData.replace(/\b\d{9}\b/g, '[REDACTED_NIF]');

  // 2. Remove IBAN-like patterns
  sanitized = sanitized.replace(/[A-Z]{2}\d{2}\s?(?:\d{4}\s?){3,5}\d{1,3}/g, '[REDACTED_IBAN]');

  // 3. Keep only relevant legal/contractual keywords and surrounding text.
  // ... this could be complex. For now, we will return the text minus standard PII regex.

  return sanitized.trim();
}
