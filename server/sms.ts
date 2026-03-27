import { ENV } from "./_core/env";
import { logger } from "./_core/logger";

export type SmsMessage = {
  to: string;
  body: string;
};

export type SmsSendResult = {
  providerMessageId?: string;
};

export interface SmsProvider {
  send(message: SmsMessage): Promise<SmsSendResult>;
}

type SmsProviderKind = "log";

class LogSmsProvider implements SmsProvider {
  async send(message: SmsMessage): Promise<SmsSendResult> {
    logger.debug("sms_log_provider", "SMS captured by log provider", {
      to: message.to,
      body: message.body,
    });
    return {};
  }
}

let providerSingleton: SmsProvider | null = null;

export function getSmsProvider(): SmsProvider {
  if (providerSingleton) return providerSingleton;

  const provider = (ENV.smsProvider?.trim().toLowerCase() || "log") as SmsProviderKind;
  if (provider !== "log") {
    throw new Error(`Unsupported SMS_PROVIDER: ${ENV.smsProvider}`);
  }

  providerSingleton = new LogSmsProvider();
  return providerSingleton;
}

export async function sendVerificationCodeSms(
  phone: string,
  code: string,
  provider: SmsProvider = getSmsProvider()
) {
  return provider.send({
    to: phone,
    body: `Tu codigo de verificacion de ManitaPro es ${code}.`,
  });
}
