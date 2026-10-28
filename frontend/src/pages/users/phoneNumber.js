/** Every account in the product is Vietnamese, so the form only asks for the national part. */
export const COUNTRY_PREFIX = '+84';

/** Keeps the digits the user typed, so pasted spaces and dots never reach the server. */
export const digitsOnly = (value) => value.replace(/\D/g, '');

/**
 * `0912 345 678` and `912345678` both become `+84912345678`; an empty box stays empty, because
 * the phone number is optional.
 */
export function toInternationalPhone(localNumber) {
  const digits = digitsOnly(localNumber).replace(/^0+/, '');
  return digits ? `${COUNTRY_PREFIX}${digits}` : '';
}
