import { formatDistanceToNow, parseISO } from "date-fns";
import { cs } from "date-fns/locale";

export function formatRelativeCs(iso: string) {
  try {
    return formatDistanceToNow(parseISO(iso), { addSuffix: true, locale: cs });
  } catch {
    return iso;
  }
}

export function formatAnswerValue(
  value: string | { label: string; value: string },
) {
  if (typeof value === "string") return value;
  return value.label ?? value.value;
}

export function patientAgeFromDob(dob: string | null) {
  if (!dob) return null;
  const born = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - born.getFullYear();
  const m = now.getMonth() - born.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < born.getDate())) age -= 1;
  return age;
}