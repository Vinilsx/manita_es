import { z } from "zod";

export const CONTACT_PREFERENCE_VALUES = ["email", "phone", "whatsapp"] as const;
export type ContactPreference = (typeof CONTACT_PREFERENCE_VALUES)[number];
const CONTACT_NAME_PATTERN = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ' -]*$/;

export const contactPreferenceSchema = z.enum(CONTACT_PREFERENCE_VALUES);

export function buildEmailSchema(message = "Introduce un email valido") {
  return z.string().email(message);
}

export function buildContactNameSchema(
  requiredMessage = "Introduce tu nombre completo",
  invalidMessage = "Introduce un nombre valido"
) {
  return z
    .string()
    .trim()
    .min(2, requiredMessage)
    .max(120, invalidMessage)
    .refine(value => CONTACT_NAME_PATTERN.test(value), invalidMessage);
}

export function getContactPreferenceLabel(preference?: ContactPreference | null) {
  switch (preference) {
    case "phone":
      return "Llamada";
    case "whatsapp":
      return "WhatsApp";
    case "email":
    default:
      return "Email";
  }
}
