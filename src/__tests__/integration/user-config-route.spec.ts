// @vitest-environment node
/**
 * Contrato de /api/user/config (GET e PUT): status, mensagens de erro, formato da
 * resposta e o que chega ao repositório. Auth e Prisma são substituídos por dublês.
 */
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
	const store = new Map<string, Record<string, unknown>>();
	const upserts: Array<{ userId: string; data: Record<string, unknown> }> =
		[];
	return {
		store,
		upserts,
		session: { value: null as unknown },
		fail: { value: false },
	};
});

vi.mock("@/auth", () => ({
	auth: async () => mocks.session.value,
}));

vi.mock("@/infra/database/prisma/prisma-user-config-repository", () => ({
	PrismaUserConfigRepository: class {
		async findByUserId(userId: string) {
			if (mocks.fail.value) throw new Error("banco fora do ar");
			return mocks.store.get(userId) ?? null;
		}
		async upsert(userId: string, data: Record<string, unknown>) {
			if (mocks.fail.value) throw new Error("banco fora do ar");
			mocks.upserts.push({ userId, data });
			const defined = Object.fromEntries(
				Object.entries(data).filter(([, value]) => value !== undefined),
			);
			const config = {
				id: "cfg-1",
				userId,
				theme: "light",
				language: "pt-BR",
				homeLayout: "default",
				notifications: true,
				timezone: "America/Sao_Paulo",
				dailyAvailableMinutes: 240,
				workdayStart: null,
				workdayEnd: null,
				...mocks.store.get(userId),
				...defined,
			};
			mocks.store.set(userId, config);
			return config;
		}
	},
}));

const { GET, PUT } = await import("@/app/api/user/config/route");

const signIn = () => {
	mocks.session.value = { user: { id: "user-1" } };
};

const put = (body: unknown, raw?: string) =>
	PUT(
		new NextRequest("http://localhost/api/user/config", {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: raw ?? JSON.stringify(body),
		}),
	);

beforeEach(() => {
	mocks.store.clear();
	mocks.upserts.length = 0;
	mocks.session.value = null;
	mocks.fail.value = false;
});

describe("GET /api/user/config", () => {
	it("responde 401 sem sessão", async () => {
		const response = await GET();
		expect(response.status).toBe(401);
		expect(await response.json()).toEqual({ error: "Não autorizado" });
	});

	it("devolve { config: null } quando o usuário ainda não tem configuração", async () => {
		signIn();
		const response = await GET();
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ config: null });
	});

	it("devolve a configuração do usuário da sessão", async () => {
		signIn();
		mocks.store.set("user-1", {
			id: "cfg-1",
			userId: "user-1",
			theme: "dark",
		});
		mocks.store.set("user-2", {
			id: "cfg-2",
			userId: "user-2",
			theme: "light",
		});

		const response = await GET();
		expect(await response.json()).toEqual({
			config: { id: "cfg-1", userId: "user-1", theme: "dark" },
		});
	});

	it("responde 500 genérico quando a leitura falha", async () => {
		signIn();
		mocks.fail.value = true;
		const response = await GET();
		expect(response.status).toBe(500);
		expect(await response.json()).toEqual({
			error: "Erro interno do servidor",
		});
	});
});

describe("PUT /api/user/config", () => {
	it("responde 401 sem sessão", async () => {
		const response = await put({ theme: "dark" });
		expect(response.status).toBe(401);
		expect(mocks.upserts).toEqual([]);
	});

	it("responde 400 para JSON inválido", async () => {
		signIn();
		const response = await put(undefined, "{não é json");
		expect(response.status).toBe(400);
		expect(await response.json()).toEqual({ error: "JSON inválido" });
	});

	it.each([
		["null", "null"],
		["número", "42"],
		["texto", '"dark"'],
		["booleano", "true"],
		["lista", '[{"theme":"dark"}]'],
	])("responde 400 quando o corpo é %s em vez de objeto", async (_, raw) => {
		signIn();
		const response = await put(undefined, raw);
		expect(response.status).toBe(400);
		expect(await response.json()).toEqual({
			error: "Envie as configurações como um objeto JSON",
		});
		expect(mocks.upserts).toEqual([]);
	});

	it.each([
		[{ theme: "azul" }, "Tema inválido"],
		[{ language: "fr-FR" }, "Idioma inválido"],
		[{ homeLayout: "grade" }, "Layout da home inválido"],
		[
			{ dailyAvailableMinutes: 10 },
			"Tempo livre por dia deve ser um número inteiro de minutos entre 30 e 960",
		],
		[
			{ dailyAvailableMinutes: 90.5 },
			"Tempo livre por dia deve ser um número inteiro de minutos entre 30 e 960",
		],
		[
			{ workdayStart: "09:00" },
			"Informe o início e o fim do dia, ou nenhum dos dois",
		],
		[
			{ workdayStart: "18:00", workdayEnd: "09:00" },
			"O fim do dia precisa ser ao menos 30 min depois do início",
		],
		[{ theme: "azul", language: "fr-FR" }, "Tema inválido"],
	])("responde 400 para %j", async (body, error) => {
		signIn();
		const response = await put(body);
		expect(response.status).toBe(400);
		expect(await response.json()).toEqual({ error });
		expect(mocks.upserts).toEqual([]);
	});

	it("grava só os campos válidos enviados e devolve { config }", async () => {
		signIn();
		const response = await put({
			theme: "dark",
			language: "",
			notifications: "sim",
			timezone: 123,
			dailyAvailableMinutes: 300,
			workdayStart: "08:30",
			workdayEnd: "17:30",
			userId: "outro-usuario",
			extra: "ignorado",
		});

		expect(response.status).toBe(200);
		expect(mocks.upserts).toEqual([
			{
				userId: "user-1",
				data: {
					theme: "dark",
					timezone: "123",
					dailyAvailableMinutes: 300,
					workdayStart: "08:30",
					workdayEnd: "17:30",
				},
			},
		]);
		const { config } = await response.json();
		expect(config).toMatchObject({
			userId: "user-1",
			theme: "dark",
			dailyAvailableMinutes: 300,
			workdayStart: "08:30",
			workdayEnd: "17:30",
		});
		expect(response.headers.get("set-cookie")).toBeNull();
	});

	it("aceita notifications false e null nos dois lados da janela do dia", async () => {
		signIn();
		await put({
			notifications: false,
			workdayStart: null,
			workdayEnd: null,
		});

		expect(mocks.upserts[0].data).toEqual({
			notifications: false,
			workdayStart: null,
			workdayEnd: null,
		});
	});

	it("grava o cookie de idioma quando o idioma muda", async () => {
		signIn();
		const response = await put({ language: "en-US" });

		expect(response.status).toBe(200);
		expect(response.headers.get("set-cookie")).toContain(
			"NEXT_LOCALE=en-US",
		);
	});

	it("responde 500 genérico quando a gravação falha", async () => {
		signIn();
		mocks.fail.value = true;
		const response = await put({ theme: "dark" });
		expect(response.status).toBe(500);
		expect(await response.json()).toEqual({
			error: "Erro interno do servidor",
		});
	});
});
