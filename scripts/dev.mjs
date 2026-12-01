// Lanza servidor + cliente en paralelo con un solo comando: npm run dev
import { spawn } from "node:child_process";

const procs = [
  ["servidor", "npx", ["tsx", "watch", "server/src/index.ts"]],
  ["cliente", "npx", ["vite", "--config", "client/vite.config.ts"]],
];

for (const [name, cmd, args] of procs) {
  const p = spawn(cmd, args, { stdio: "inherit", shell: true });
  p.on("exit", (code) => {
    console.log(`[${name}] terminó con código ${code}`);
    process.exit(code ?? 0);
  });
}
