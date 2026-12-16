import type { UserConfigRepository } from "@/modules/user-config/repository";
import type {
	UserConfig,
	UserConfigChanges,
} from "@/modules/user-config/types";
import {
	InvalidUserConfigError,
	getUserConfig,
	parseUserConfigChanges,
	updateUserConfig,
} from "@/modules/user-config/use-cases";
import { describe, expect, it } from "vitest";

function setup(existing: UserConfig | null = null) {
	const upserts: Array<{ userId: string; changes: UserConfigChanges }> = [];
	const repo: UserConfigRepository = {
		findByUserId: async (userId) =>
			existing && existing.userId === userId ? existing : null,
		upsert: async (userId, changes) => {
			upserts.push({ userId, changes });
			return { ...(existing as UserConfig), userId, ...changes };
		},
	};
	return { repo, upserts };
}

describe("configuração do usuário", () => {
	it("lê só a configuração do próprio usuário", async () => {
		const config = {
			id: "c1",
			userId: "user-1",
			theme: "dark",
		} as UserConfig;
		const { repo } = setup(config);

		expect(await getUserConfig(repo, "user-1")).toBe(config);
		expect(await getUserConfig(repo, "user-2")).toBeNull();
	});

	it("descarta campos vazios, desconhecidos e notifications não booleano", () => {
		expect(
			parseUserConfigChanges({
				theme: "",
				language: undefined,
				notifications: "sim",
				timezone: 0,
				userId: "outro",
			}),
		).toEqual({});
	});

	it("aceita valores válidos e converte o fuso para texto", () => {
		expect(
			parseUserConfigChanges({
				theme: "system",
				language: "es-ES",
				homeLayout: "openclaw",
				notifications: false,
				timezone: "America/Manaus",
				dailyAvailableMinutes: 30,
				workdayStart: null,
				workdayEnd: null,
			}),
		).toEqual({
			theme: "system",
			language: "es-ES",
			homeLayout: "openclaw",
			notifications: false,
			timezone: "America/Manaus",
			dailyAvailableMinutes: 30,
			workdayStart: null,
			workdayEnd: null,
		});
	});

	it("recusa valores inválidos com a mensagem da primeira regra violada", () => {
		const message = (
			body: Parameters<typeof parseUserConfigChanges>[0],
		) => {
			try {
				parseUserConfigChanges(body);
				return null;
			} catch (error) {
				expect(error).toBeInstanceOf(InvalidUserConfigError);
				return (error as Error).message;
			}
		};

		expect(message({ theme: "azul", homeLayout: "x" })).toBe(
			"Tema inválido",
		);
		expect(message({ language: "pt-PT" })).toBe("Idioma inválido");
		expect(message({ homeLayout: "x" })).toBe("Layout da home inválido");
		expect(message({ dailyAvailableMinutes: null })).toMatch(/Tempo livre/);
		expect(message({ dailyAvailableMinutes: 961 })).toMatch(/Tempo livre/);
		expect(message({ workdayEnd: "18:00" })).toMatch(/início e o fim/);
		for (const body of [null, undefined, 42, "dark", true, []]) {
			expect(message(body)).toBe(
				"Envie as configurações como um objeto JSON",
			);
		}
	});

	it("grava só as mudanças validadas e não grava nada quando há erro", async () => {
		const { repo, upserts } = setup();

		await updateUserConfig(repo, "user-1", { theme: "dark", timezone: "" });
		await expect(
			updateUserConfig(repo, "user-1", { theme: "azul" }),
		).rejects.toBeInstanceOf(InvalidUserConfigError);

		expect(upserts).toEqual([
			{ userId: "user-1", changes: { theme: "dark" } },
		]);
	});
});
