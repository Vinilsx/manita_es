import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerLocalAuthRoutes } from "./localAuth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { logger, serializeError } from "./logger";
import { serveStatic, setupVite } from "./vite";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);

  app.use((req, res, next) => {
    const requestId = randomUUID();
    const startTime = Date.now();

    res.setHeader("x-request-id", requestId);
    (req as typeof req & { requestId?: string }).requestId = requestId;

    res.on("finish", () => {
      const durationMs = Date.now() - startTime;
      const statusCode = res.statusCode;
      if (statusCode < 400) {
        return;
      }

      const level = statusCode >= 500 ? "error" : "warn";

      logger[level]("http_request", `${req.method} ${req.originalUrl}`, {
        requestId,
        statusCode,
        durationMs,
        ip: req.ip ?? req.socket?.remoteAddress ?? "unknown",
      });
    });

    next();
  });

  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.use("/uploads", express.static(path.resolve(import.meta.dirname, "..", "..", "uploads")));
  // Local auth routes (register, login)
  registerLocalAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    logger.warn("server_port_fallback", "Preferred port is busy, using fallback port", {
      preferredPort,
      port,
    });
  }

  server.listen(port, () => {
    logger.info("server_started", "Server is running", {
      url: `http://localhost:${port}/`,
      nodeEnv: process.env.NODE_ENV ?? "development",
      logLevel: process.env.LOG_LEVEL ?? "default",
    });
  });
}

process.on("unhandledRejection", error => {
  logger.error("process_unhandled_rejection", "Unhandled promise rejection", {
    error: serializeError(error),
  });
});

process.on("uncaughtException", error => {
  logger.error("process_uncaught_exception", "Uncaught exception", {
    error: serializeError(error),
  });
});

startServer().catch(error => {
  logger.error("server_start_failed", "Failed to start server", {
    error: serializeError(error),
  });
  process.exitCode = 1;
});
