import { addMonths } from "date-fns";

export const REQUEST_DEADLINE_MAX_MONTHS = 6;
export type RequestUrgency = "low" | "medium" | "high";

function pad(value: number) {
  return value.toString().padStart(2, "0");
}

export function formatDateInputValue(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getRequestDeadlineBounds(now = new Date()) {
  return {
    minDate: formatDateInputValue(now),
    maxDate: formatDateInputValue(addMonths(now, REQUEST_DEADLINE_MAX_MONTHS)),
  };
}

export function isValidDateInputValue(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day, 12));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function parseDateInputValue(value?: string | null) {
  if (!value || !isValidDateInputValue(value)) return undefined;

  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12));
}

export function formatDeadlineDate(date?: Date | null, locale = "es-ES") {
  if (!date) return undefined;

  return date.toLocaleDateString(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatDeadlineRange(
  startDate?: Date | null,
  endDate?: Date | null,
  locale = "es-ES"
) {
  const startLabel = formatDeadlineDate(startDate, locale);
  const endLabel = formatDeadlineDate(endDate, locale);

  if (startLabel && endLabel) return `Del ${startLabel} al ${endLabel}`;
  if (startLabel) return `Desde el ${startLabel}`;
  if (endLabel) return `Hasta el ${endLabel}`;
  return "Sin plazo indicado";
}

export function deriveUrgencyFromDeadline(endDate: Date, now = new Date()): RequestUrgency {
  const utcToday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const utcEndDate = Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), endDate.getUTCDate());
  const diffInDays = Math.max(0, Math.ceil((utcEndDate - utcToday) / (1000 * 60 * 60 * 24)));

  if (diffInDays <= 7) return "high";
  if (diffInDays <= 30) return "medium";
  return "low";
}
