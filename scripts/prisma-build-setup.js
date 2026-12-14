#!/usr/bin/env node

// Prepara o Prisma durante o build.
// Migrations rodam em todo deploy (produção e preview), já que os previews usam o mesmo
// banco e quebrariam sem as colunas novas. O seed só roda no deploy de produção da Vercel
// (VERCEL_ENV=production) ou em builds fora da Vercel.

import { spawnSync } from "node:child_process";

function run(script) {
	const cmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
	const result = spawnSync(cmd, ["run", script], { stdio: "inherit" });
	if (result.status !== 0) process.exit(result.status ?? 1);
}

const vercelEnv = process.env.VERCEL_ENV;
const shouldSeed = !vercelEnv || vercelEnv === "production";

run("prisma:generate");
run("prisma:migrate:deploy");

if (shouldSeed) {
	run("prisma:seed");
} else {
	console.log(`⏭️  VERCEL_ENV=${vercelEnv}: seed ignorado (só roda em produção).`);
}
