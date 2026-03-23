type LogLevel = "debug" | "info" | "warn" | "error";

type LogMeta = Record<string, unknown> | undefined;

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function resolveLogLevel(): LogLevel {
  const value = process.env.LOG_LEVEL?.trim().toLowerCase();
  if (value === "debug" || value === "info" || value === "warn" || value === "error") {
    return value;
  }

  return process.env.NODE_ENV === "development" ? "warn" : "info";
}

function shouldLog(level: LogLevel) {
  return LEVEL_PRIORITY[level] >= LEVEL_PRIORITY[resolveLogLevel()];
}

export function serializeError(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  return error;
}

function stringifyMeta(meta: LogMeta) {
  if (!meta || Object.keys(meta).length === 0) {
    return "";
  }

  return ` ${JSON.stringify(meta, (_key, value) => {
    if (value instanceof Error) {
      return serializeError(value);
    }
    return value;
  })}`;
}

function write(level: LogLevel, event: string, message: string, meta?: LogMeta) {
  if (!shouldLog(level)) {
    return;
  }

  const line = `[${new Date().toISOString()}] ${level.toUpperCase()} ${event} ${message}${stringifyMeta(meta)}`;

  if (level === "error") {
    console.error(line);
    return;
  }

  if (level === "warn") {
    console.warn(line);
    return;
  }

  console.log(line);
}

export const logger = {
  debug(event: string, message: string, meta?: LogMeta) {
    write("debug", event, message, meta);
  },
  info(event: string, message: string, meta?: LogMeta) {
    write("info", event, message, meta);
  },
  warn(event: string, message: string, meta?: LogMeta) {
    write("warn", event, message, meta);
  },
  error(event: string, message: string, meta?: LogMeta) {
    write("error", event, message, meta);
  },
};
