export const MOVING_CATEGORY_SLUG = "mudanzas";

export const SPANISH_POSTAL_CODE_REGEX = /^(?:0[1-9]|[1-4]\d|5[0-2])\d{3}$/;

export function isValidSpanishPostalCode(value: string) {
  return SPANISH_POSTAL_CODE_REGEX.test(value.trim());
}
