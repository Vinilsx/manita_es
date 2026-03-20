import { TRPCError } from "@trpc/server";
import type { TrpcContext } from "./_core/context";

type RateLimitBucket = {
  hits: number[];
};

function getHeaderValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function getClientIp(req: TrpcContext["req"]) {
  const forwardedFor = getHeaderValue(req.headers["x-forwarded-for"]);
  if (forwardedFor) {
    const [first] = forwardedFor.split(",");
    if (first?.trim()) return first.trim();
  }

  if (req.ip) return req.ip;
  if (req.socket?.remoteAddress) return req.socket.remoteAddress;

  return "unknown";
}

function createMemoryRateLimiter(maxHits: number, windowMs: number) {
  const buckets = new Map<string, RateLimitBucket>();

  return {
    consume(key: string, now = Date.now()) {
      const windowStart = now - windowMs;
      const bucket = buckets.get(key) ?? { hits: [] };
      bucket.hits = bucket.hits.filter(timestamp => timestamp > windowStart);

      if (bucket.hits.length >= maxHits) {
        buckets.set(key, bucket);
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Demasiadas solicitudes. Intentalo de nuevo en unos minutos.",
        });
      }

      bucket.hits.push(now);
      buckets.set(key, bucket);
    },
    reset() {
      buckets.clear();
    },
  };
}

const createRequestLimiter = createMemoryRateLimiter(5, 15 * 60 * 1000);
const uploadImageLimiter = createMemoryRateLimiter(20, 15 * 60 * 1000);

export function assertCreateRequestRateLimit(req: TrpcContext["req"]) {
  createRequestLimiter.consume(getClientIp(req));
}

export function assertUploadImageRateLimit(req: TrpcContext["req"]) {
  uploadImageLimiter.consume(getClientIp(req));
}

export function resetRequestRateLimiters() {
  createRequestLimiter.reset();
  uploadImageLimiter.reset();
}
