export interface ServerEnv {
  port: number;
  nodeEnv: string;
  isProd: boolean;
  allowedOrigins: string[];
  redisUrl?: string;
}

export function loadEnv(): ServerEnv {
  const port = Number(process.env.PORT ?? 2567);
  const nodeEnv = process.env.NODE_ENV ?? "development";
  const isProd = nodeEnv === "production";

  const rawOrigins =
    process.env.ALLOWED_ORIGINS ??
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173";

  const allowedOrigins = rawOrigins
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  return {
    port: Number.isFinite(port) && port > 0 ? port : 2567,
    nodeEnv,
    isProd,
    allowedOrigins,
    redisUrl: process.env.REDIS_URL?.trim() || undefined,
  };
}
