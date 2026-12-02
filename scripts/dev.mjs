import { spawn } from "node:child_process";

const isWindows = process.platform === "win32";
const npmCmd = isWindows ? "npm.cmd" : "npm";

function startProcess(name, args) {
  const child = spawn(npmCmd, args, {
    stdio: "inherit",
    shell: isWindows,
  });
  child.on("exit", (code) => {
    if (code !== 0 && code !== null) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  return child;
}

const server = startProcess("server", ["run", "dev", "-w", "@brain-brawl/server"]);
const web = startProcess("web", ["run", "dev", "-w", "@brain-brawl/web"]);

function shutdown() {
  server.kill("SIGTERM");
  web.kill("SIGTERM");
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
