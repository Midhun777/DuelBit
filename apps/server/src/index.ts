import { loadEnv } from "./config/env.js";
import serverConfig from "./app.config.js";

const env = loadEnv();

async function bootstrap() {
  await serverConfig.listen(env.port);
  console.log(`BRAIN BRAWL Colyseus server listening on port ${env.port} (${env.nodeEnv})`);
}

const handleShutdown = async (signal: string) => {
  console.log(`Received ${signal}, shutting down BRAIN BRAWL server gracefully...`);
  try {
    await serverConfig.gracefullyShutdown(false);
  } catch (err) {
    console.error("Error during graceful shutdown:", err);
  }
  process.exit(0);
};

process.on("SIGINT", () => void handleShutdown("SIGINT"));
process.on("SIGTERM", () => void handleShutdown("SIGTERM"));

if (process.env.NODE_ENV !== "test") {
  void bootstrap();
}
