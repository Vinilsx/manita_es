export const ENV = {
  appId: process.env.VITE_APP_ID ?? "manita-local",
  cookieSecret: process.env.JWT_SECRET ?? "dev-secret",
  databaseUrl: process.env.DATABASE_URL ?? "",
  emailProvider: process.env.EMAIL_PROVIDER ?? "log",
  emailFrom: process.env.EMAIL_FROM ?? "Manita <no-reply@manita.local>",
  emailReplyTo: process.env.EMAIL_REPLY_TO ?? "",
  logLevel: process.env.LOG_LEVEL ?? "",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  smsProvider: process.env.SMS_PROVIDER ?? "log",
  isProduction: process.env.NODE_ENV === "production",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
};
