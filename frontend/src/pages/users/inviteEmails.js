/** Address handling for the invite wizard: pure string work, no React and no network. */

const EMAIL_PATTERN = /^[^@\s]+@[^@\s.]+\.[^@\s]+$/;
const SEPARATORS = /[\s,;]+/;

export const isValidEmail = (value) => EMAIL_PATTERN.test(value);

/** Splits whatever was typed, pasted or imported into a de-duplicated list of addresses. */
export function parseEmails(raw) {
  return [
    ...new Set(
      raw
        .split(SEPARATORS)
        // `<someone@example.com>` is what a mail client puts on the clipboard.
        .map((value) => value.trim().replace(/^<|>$/g, '').toLowerCase())
        .filter(Boolean),
    ),
  ];
}

/** Adds addresses to the ones already collected, keeping the order and dropping repeats. */
export const mergeEmails = (existing, incoming) => [...new Set([...existing, ...incoming])];
