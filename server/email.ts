import { ENV } from "./_core/env";
import { logger } from "./_core/logger";

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
};

export type EmailSendResult = {
  providerMessageId?: string;
};

export interface EmailProvider {
  send(message: EmailMessage): Promise<EmailSendResult>;
}

type EmailProviderKind = "log" | "resend";

type RawEmailEnv = {
  emailProvider?: string;
  emailFrom?: string;
  emailReplyTo?: string;
  resendApiKey?: string;
};

type ResolvedEmailConfig =
  | {
      provider: "log";
      from: string;
      replyTo?: string;
    }
  | {
      provider: "resend";
      from: string;
      replyTo?: string;
      resendApiKey: string;
    };

export type RequestConfirmationInput = {
  requestId: number;
  contactName: string;
  contactEmail: string;
  title: string;
  description: string;
  urgency?: "low" | "medium" | "high" | null;
  preferredDate?: Date | null;
  contactPhone: string;
  contactPhoneAlt?: string | null;
};

const DEFAULT_FROM = "Manita <no-reply@manita.local>";

export function resolveEmailConfig(raw: RawEmailEnv): ResolvedEmailConfig {
  const provider = (raw.emailProvider?.trim().toLowerCase() || "log") as EmailProviderKind;
  const from = raw.emailFrom?.trim() || DEFAULT_FROM;
  const replyTo = raw.emailReplyTo?.trim() || undefined;

  if (provider === "log") {
    return { provider, from, replyTo };
  }

  if (provider === "resend") {
    const resendApiKey = raw.resendApiKey?.trim();
    if (!resendApiKey) {
      throw new Error("RESEND_API_KEY is required when EMAIL_PROVIDER=resend");
    }

    if (!raw.emailFrom?.trim()) {
      throw new Error("EMAIL_FROM is required when EMAIL_PROVIDER=resend");
    }

    return { provider, from, replyTo, resendApiKey };
  }

  throw new Error(`Unsupported EMAIL_PROVIDER: ${raw.emailProvider}`);
}

class LogEmailProvider implements EmailProvider {
  constructor(private readonly config: Extract<ResolvedEmailConfig, { provider: "log" }>) {}

  async send(message: EmailMessage): Promise<EmailSendResult> {
    logger.debug("email_log_provider", "Email captured by log provider", {
      from: this.config.from,
      to: message.to,
      subject: message.subject,
      replyTo: message.replyTo ?? this.config.replyTo,
      previewText: message.text,
    });
    return {};
  }
}

class ResendEmailProvider implements EmailProvider {
  constructor(private readonly config: Extract<ResolvedEmailConfig, { provider: "resend" }>) {}

  async send(message: EmailMessage): Promise<EmailSendResult> {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.config.resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.config.from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
        reply_to: message.replyTo ?? this.config.replyTo,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Resend request failed (${response.status}): ${body}`);
    }

    const data = (await response.json()) as { id?: string };
    return { providerMessageId: data.id };
  }
}

let providerSingleton: EmailProvider | null = null;

export function getEmailProvider(): EmailProvider {
  if (providerSingleton) {
    return providerSingleton;
  }

  const config = resolveEmailConfig({
    emailProvider: ENV.emailProvider,
    emailFrom: ENV.emailFrom,
    emailReplyTo: ENV.emailReplyTo,
    resendApiKey: ENV.resendApiKey,
  });

  providerSingleton =
    config.provider === "resend"
      ? new ResendEmailProvider(config)
      : new LogEmailProvider(config);

  return providerSingleton;
}

function formatUrgencyLabel(urgency?: "low" | "medium" | "high" | null) {
  switch (urgency) {
    case "low":
      return "Sin prisa";
    case "high":
      return "Urgente";
    case "medium":
    default:
      return "Normal";
  }
}

function formatPreferredDate(preferredDate?: Date | null) {
  if (!preferredDate) return "Sin fecha preferida";
  return preferredDate.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function buildRequestConfirmationEmail(input: RequestConfirmationInput): EmailMessage {
  const urgencyLabel = formatUrgencyLabel(input.urgency);
  const preferredDateLabel = formatPreferredDate(input.preferredDate);
  const safeDescription = input.description.trim();

  return {
    to: input.contactEmail,
    subject: `Confirmación de solicitud #${input.requestId} | Manita`,
    text: [
      `Hola ${input.contactName},`,
      "",
      "Hemos recibido tu solicitud correctamente.",
      `ID de solicitud: #${input.requestId}`,
      `Título: ${input.title}`,
      `Urgencia: ${urgencyLabel}`,
      `Fecha preferida: ${preferredDateLabel}`,
      `Teléfono principal: ${input.contactPhone}`,
      ...(input.contactPhoneAlt ? [`Teléfono alternativo: ${input.contactPhoneAlt}`] : []),
      `Resumen: ${safeDescription}`,
      "",
      "Próximos pasos:",
      "1. Revisaremos tu solicitud.",
      "2. La compartiremos con profesionales compatibles de tu zona.",
      "3. Te contactarán si encajan con el trabajo solicitado.",
      "",
      "Gracias por confiar en Manita.",
    ].join("\n"),
    html: `
      <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">
        <h1 style="font-size: 20px; margin-bottom: 16px;">Solicitud recibida</h1>
        <p>Hola ${input.contactName},</p>
        <p>Hemos recibido tu solicitud correctamente y ya está en proceso.</p>
        <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0 0 8px;"><strong>ID de solicitud:</strong> #${input.requestId}</p>
          <p style="margin: 0 0 8px;"><strong>Título:</strong> ${input.title}</p>
          <p style="margin: 0 0 8px;"><strong>Urgencia:</strong> ${urgencyLabel}</p>
          <p style="margin: 0 0 8px;"><strong>Fecha preferida:</strong> ${preferredDateLabel}</p>
          <p style="margin: 0 0 8px;"><strong>Teléfono principal:</strong> ${input.contactPhone}</p>
          ${
            input.contactPhoneAlt
              ? `<p style="margin: 0 0 8px;"><strong>Teléfono alternativo:</strong> ${input.contactPhoneAlt}</p>`
              : ""
          }
          <p style="margin: 0;"><strong>Resumen:</strong> ${safeDescription}</p>
        </div>
        <p><strong>Próximos pasos:</strong></p>
        <ol style="padding-left: 20px;">
          <li>Revisaremos tu solicitud.</li>
          <li>La compartiremos con profesionales compatibles de tu zona.</li>
          <li>Te contactarán si encajan con el trabajo solicitado.</li>
        </ol>
        <p>Gracias por confiar en Manita.</p>
      </div>
    `.trim(),
  };
}

export async function sendRequestConfirmationEmail(
  input: RequestConfirmationInput,
  provider: EmailProvider = getEmailProvider()
): Promise<EmailSendResult> {
  const message = buildRequestConfirmationEmail(input);
  return provider.send(message);
}
