#!/usr/bin/env node

// Prepara o Prisma durante o build.
// Migrations e seed só rodam no deploy de produção da Vercel (VERCEL_ENV=production)
// ou em builds fora da Vercel. Deploys de preview e development só geram o client,
// para não alterar o banco de produção nem ocupar suas conexões.

import { spawnSync } from "node:child_process";

function run(script) {
	const cmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
	const result = spawnSync(cmd, ["run", script], { stdio: "inherit" });
	if (result.status !== 0) process.exit(result.status ?? 1);
}

const vercelEnv = process.env.VERCEL_ENV;
const shouldMigrate = !vercelEnv || vercelEnv === "production";

run("prisma:generate");

if (shouldMigrate) {
	run("prisma:migrate:deploy");
	run("prisma:seed");
} else {
	console.log(
		`⏭️  VERCEL_ENV=${vercelEnv}: migrations e seed ignorados (só rodam em produção).`,
	);
}
