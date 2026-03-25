import { describe, expect, it, vi } from "vitest";
import {
  buildRequestConfirmationEmail,
  resolveEmailConfig,
  sendRequestConfirmationEmail,
  type EmailProvider,
} from "./email";

describe("email config", () => {
  it("uses log provider by default", () => {
    const config = resolveEmailConfig({});

    expect(config).toEqual({
      provider: "log",
      from: "Manita <no-reply@manita.local>",
      replyTo: undefined,
    });
  });

  it("requires provider credentials for resend", () => {
    expect(() =>
      resolveEmailConfig({
        emailProvider: "resend",
        emailFrom: "",
        resendApiKey: "",
      })
    ).toThrow("RESEND_API_KEY is required when EMAIL_PROVIDER=resend");
  });
});

describe("request confirmation email", () => {
  it("builds the confirmation payload with request id and next steps", () => {
    const email = buildRequestConfirmationEmail({
      requestId: 42,
      contactName: "Ana",
      contactEmail: "ana@example.com",
      contactPhone: "+34600111222",
      contactPhoneAlt: "+34611999888",
      title: "Necesito un electricista",
      description: "Tengo una avería en el cuadro eléctrico.",
      deadlineStartDate: new Date("2026-03-20T12:00:00.000Z"),
      deadlineEndDate: new Date("2026-03-25T12:00:00.000Z"),
    });

    expect(email.subject).toContain("#42");
    expect(email.text).toContain("Próximos pasos");
    expect(email.text).toContain("Plazo del pedido: Del 20/03/2026 al 25/03/2026");
    expect(email.html).toContain("Solicitud recibida");
    expect(email.to).toBe("ana@example.com");
  });

  it("sends through the injected provider", async () => {
    const send = vi.fn().mockResolvedValue({ providerMessageId: "msg_123" });
    const provider: EmailProvider = { send };

    const result = await sendRequestConfirmationEmail(
      {
        requestId: 7,
        contactName: "Luis",
        contactEmail: "luis@example.com",
        contactPhone: "+34600111222",
        title: "Mudanza local",
        description: "Necesito mover cajas y muebles.",
      },
      provider
    );

    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0]?.[0].subject).toContain("#7");
    expect(result).toEqual({ providerMessageId: "msg_123" });
  });
});
