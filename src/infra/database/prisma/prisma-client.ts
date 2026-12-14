import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { withAccelerate } from "@prisma/extension-accelerate";
import { attachDatabasePool } from "@vercel/functions";
import pkg from "pg";

const { Pool } = pkg;

const connectionString = process.env.DATABASE_URL;
const directConnectionString = process.env.DIRECT_DATABASE_URL || process.env.DIRECT_URL;
const isAccelerateEnabled = Boolean(connectionString?.startsWith("prisma://"));

/**
 * Garante que as conexões do pool voltem ao banco quando a instância do
 * servidor para. As conexões pertencem ao servidor, não ao usuário: fechar o
 * app no celular não as libera, mas a instância ficar ociosa ou encerrar, sim.
 */
function releaseConnectionsOnShutdown(pool: InstanceType<typeof Pool>) {
	// O middleware (Edge) também importa este arquivo; lá não há processo Node.
	if (process.env.NEXT_RUNTIME !== "nodejs") return;

	// Na Vercel: fecha as conexões ociosas antes de a função ser suspensa.
	attachDatabasePool(pool);

	// Encerramento do processo (deploy novo, `next start` parado, Ctrl+C).
	if (globalThis.__prismaShutdownHooked) return;
	globalThis.__prismaShutdownHooked = true;
	let closing: Promise<void> | undefined;
	const closePool = (): Promise<void> => {
		const pending =
			closing ??
			pool.end().catch(() => {
				// O processo já está saindo; não há o que fazer com a falha.
			});
		closing = pending;
		return pending;
	};
	const onSignal = (signal: NodeJS.Signals) => {
		closePool().finally(() => {
			// Sem outro handler (ex.: do Next), devolve ao Node o comportamento
			// padrão de encerrar o processo, que um listener de sinal desativa.
			if (process.listenerCount(signal) === 0) {
				process.kill(process.pid, signal);
			}
		});
	};
	process.once("SIGTERM", onSignal);
	process.once("SIGINT", onSignal);
	process.once("beforeExit", () => {
		closePool();
	});
}

function createPrismaClient() {
	if (isAccelerateEnabled && connectionString) {
		return new PrismaClient({
			accelerateUrl: connectionString,
		}).$extends(withAccelerate());
	}

	// Em runtime usa DATABASE_URL (pooler de transação do Supabase, porta 6543).
	// DIRECT_URL fica para o Prisma CLI (migrations); só é usada aqui como fallback.
	// Pool pequeno por instância serverless para não esgotar as conexões do banco.
	// Em produção, conexões ociosas são devolvidas rápido: cada instância quente
	// que segura conexões ocupa vagas do pooler (limite de 15 clientes no Supabase).
	const isProduction = process.env.NODE_ENV === "production";
	const pool = new Pool({
		connectionString: connectionString || directConnectionString,
		max: isProduction ? 2 : 10,
		idleTimeoutMillis: isProduction ? 5000 : 30000,
		connectionTimeoutMillis: 5000,
		// Não deixa conexões ociosas manterem o processo vivo.
		allowExitOnIdle: true,
	});

	releaseConnectionsOnShutdown(pool);

	const adapter = new PrismaPg(pool);

	return new PrismaClient({
		adapter,
	});
}

type PrismaInstance = PrismaClient;

declare global {
	var __prisma: PrismaInstance | undefined;
	var __prismaShutdownHooked: boolean | undefined;
}

export const prisma =
	globalThis.__prisma || (createPrismaClient() as unknown as PrismaInstance);

if (process.env.NODE_ENV !== "production") {
	globalThis.__prisma = prisma;
}
