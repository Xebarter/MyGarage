import { execSync } from "node:child_process";

// Vercel sets VERCEL=1. Use a normal Next.js build there — OpenNext Cloudflare
// produces a Worker entrypoint that Vercel cannot run.
if (process.env.VERCEL === "1") {
  execSync("npx next build --webpack", {
    stdio: "inherit",
    env: process.env,
  });
  process.exit(0);
}

// Same switches OpenNext sets before it invokes `npm run build`.
process.env.NEXT_PRIVATE_STANDALONE = "true";
process.env.NEXT_PRIVATE_OUTPUT_TRACE_ROOT = process.cwd();

execSync("npx next build --webpack", {
  stdio: "inherit",
  env: process.env,
});

execSync("npx opennextjs-cloudflare build --skipNextBuild", {
  stdio: "inherit",
  env: process.env,
});
