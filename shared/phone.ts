const SPANISH_PHONE_CORE_REGEX = /^[6789]\d{8}$/;

function stripCommonSeparators(value: string) {
  return value.replace(/[\s().-]/g, "");
}

export function extractSpanishPhoneCore(value: string): string {
  let normalized = stripCommonSeparators(value);

  if (normalized.startsWith("+34")) {
    normalized = normalized.slice(3);
  } else if (normalized.startsWith("0034")) {
    normalized = normalized.slice(4);
  } else if (normalized.startsWith("34") && normalized.length === 11) {
    normalized = normalized.slice(2);
  }

  return normalized;
}

export function isValidSpanishPhone(value: string): boolean {
  return SPANISH_PHONE_CORE_REGEX.test(extractSpanishPhoneCore(value));
}

export function toSpanishE164(value: string): string {
  const core = extractSpanishPhoneCore(value);

  if (!SPANISH_PHONE_CORE_REGEX.test(core)) {
    throw new Error("Invalid Spanish phone");
  }

  return `+34${core}`;
}

export function formatSpanishPhoneDisplay(value: string): string {
  const core = extractSpanishPhoneCore(value);

  if (core.length !== 9) {
    return value;
  }

  return `+34 ${core.slice(0, 3)} ${core.slice(3, 6)} ${core.slice(6)}`;
}
