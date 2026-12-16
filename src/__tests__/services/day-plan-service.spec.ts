import {
	DAY_FOCUS_LIMIT,
	DayPlanService,
	type DayPlanTodo,
} from "@/domain/services/day-plan-service";
import { describe, expect, it } from "vitest";

const TODAY = "2026-12-14";
const START = new Date("2026-12-01T12:00:00-03:00");

let nextId = 1;
function pontual(overrides: Partial<DayPlanTodo> = {}): DayPlanTodo {
	return {
		id: `t-${nextId++}`,
		title: "Tarefa",
		recurrence: "none",
		startDate: START,
		...overrides,
	};
}

function daily(overrides: Partial<DayPlanTodo> = {}): DayPlanTodo {
	return pontual({ recurrence: "daily", ...overrides });
}

const plan = (todos: DayPlanTodo[], availableMinutes = 240) =>
	DayPlanService.calculate({ todos, today: TODAY, availableMinutes });

describe("DayPlanService", () => {
	describe("foco do dia", () => {
		it("ordena o foco por horário, com as sem horário no fim, e repassa o horário", () => {
			const result = plan([
				pontual({ title: "Sem horário", focusDate: TODAY }),
				pontual({
					title: "Tarde",
					focusDate: TODAY,
					scheduledTime: "15:00",
				}),
				pontual({
					title: "Manhã",
					focusDate: TODAY,
					scheduledTime: "09:00",
				}),
			]);

			expect(result.focus.map((f) => [f.title, f.scheduledTime])).toEqual(
				[
					["Manhã", "09:00"],
					["Tarde", "15:00"],
					["Sem horário", undefined],
				],
			);
		});

		it("lista só o foco de hoje e marca as já feitas", () => {
			const result = plan([
				pontual({ title: "A", focusDate: TODAY }),
				pontual({
					title: "B",
					focusDate: TODAY,
					lastCompletedDate: TODAY,
				}),
				pontual({ title: "C", focusDate: "2026-12-13" }),
				pontual({ title: "D" }),
			]);

			expect(result.focus.map((f) => [f.title, f.completed])).toEqual([
				["A", false],
				["B", true],
			]);
			expect(result.slotsLeft).toBe(DAY_FOCUS_LIMIT - 2);
		});

		it("recorrente concluída hoje aparece como feita", () => {
			const result = plan([
				daily({ focusDate: TODAY, lastCompletedDate: TODAY }),
			]);
			expect(result.focus[0].completed).toBe(true);
		});

		it("aceita como foco só tarefa ativa e pendente hoje", () => {
			expect(DayPlanService.canBeFocus(pontual(), TODAY)).toBe(true);
			expect(
				DayPlanService.canBeFocus(
					pontual({ lastCompletedDate: "2026-12-10" }),
					TODAY,
				),
			).toBe(false);
			expect(
				DayPlanService.canBeFocus(
					daily({ endedAt: new Date() }),
					TODAY,
				),
			).toBe(false);
			expect(
				DayPlanService.canBeFocus(
					pontual({
						startDate: new Date("2026-12-20T12:00:00-03:00"),
					}),
					TODAY,
				),
			).toBe(false);
		});
	});

	describe("carga do dia", () => {
		it("soma foco, recorrentes de hoje e pontuais com prazo até hoje; ignora a lista de espera", () => {
			const result = plan([
				pontual({ estimatedMinutes: 30, focusDate: TODAY }),
				daily({ estimatedMinutes: 45 }),
				pontual({ estimatedMinutes: 60, dueDate: "2026-12-10" }),
				pontual({ estimatedMinutes: 15, dueDate: TODAY }),
				pontual({ estimatedMinutes: 120 }),
				pontual({ estimatedMinutes: 90, dueDate: "2026-12-20" }),
				pontual({
					estimatedMinutes: 25,
					focusDate: TODAY,
					lastCompletedDate: TODAY,
				}),
			]);

			expect(result.load).toMatchObject({
				plannedMinutes: 150,
				taskCount: 4,
				unestimatedCount: 0,
			});
		});

		it("conta tarefas sem estimativa sem inventar minutos", () => {
			const result = plan([
				daily(),
				pontual({ focusDate: TODAY, estimatedMinutes: 30 }),
			]);
			expect(result.load).toMatchObject({
				plannedMinutes: 30,
				unestimatedCount: 1,
				taskCount: 2,
			});
		});

		it("classifica folgado, cheio e sobrecarregado", () => {
			const withMinutes = (minutes: number) =>
				plan([daily({ estimatedMinutes: minutes })], 100);

			expect(withMinutes(80).load.status).toBe("folgado");
			expect(withMinutes(81).load.status).toBe("cheio");
			expect(withMinutes(100).load.status).toBe("cheio");
			expect(withMinutes(101).load).toMatchObject({
				status: "sobrecarregado",
				percent: 101,
			});
		});
	});

	describe("prazos", () => {
		it("lista atrasadas da mais antiga para a mais recente, ignorando concluídas e recorrentes", () => {
			const result = plan([
				pontual({ title: "1 dia", dueDate: "2026-12-13" }),
				pontual({ title: "4 dias", dueDate: "2026-12-10" }),
				pontual({
					title: "feita",
					dueDate: "2026-12-10",
					lastCompletedDate: "2026-12-11",
				}),
				daily({ title: "recorrente", dueDate: "2026-12-10" }),
			]);

			expect(result.overdue.map((o) => [o.title, o.daysLate])).toEqual([
				["4 dias", 4],
				["1 dia", 1],
			]);
		});

		it("avisa o que vence hoje e amanhã, mas não depois", () => {
			const result = plan([
				pontual({ title: "hoje", dueDate: TODAY }),
				pontual({ title: "amanhã", dueDate: "2026-12-15" }),
				pontual({ title: "depois", dueDate: "2026-12-16" }),
			]);

			expect(result.dueSoon.map((d) => [d.title, d.daysLeft])).toEqual([
				["hoje", 0],
				["amanhã", 1],
			]);
		});
	});

	describe("revisão do dia anterior", () => {
		it("traz o foco passado ainda pendente e ignora o que foi feito ou encerrado", () => {
			const result = plan([
				pontual({ title: "pendente", focusDate: "2026-12-13" }),
				pontual({
					title: "feita",
					focusDate: "2026-12-13",
					lastCompletedDate: "2026-12-13",
				}),
				daily({
					title: "encerrada",
					focusDate: "2026-12-12",
					endedAt: new Date(),
				}),
				pontual({ title: "hoje", focusDate: TODAY }),
			]);

			expect(result.carryOver.map((c) => [c.title, c.focusDate])).toEqual(
				[["pendente", "2026-12-13"]],
			);
		});
	});
});

describe("agenda do dia", () => {
	const at = (time: string) => {
		const [h, m] = time.split(":").map(Number);
		return h * 60 + m;
	};

	it("lista em ordem cronológica as tarefas com horário que fazem parte de hoje, inclusive as feitas hoje", () => {
		const { agenda } = plan([
			daily({ title: "Academia", scheduledTime: "07:00" }),
			pontual({
				title: "Reunião",
				scheduledTime: "14:00",
				estimatedMinutes: 60,
				dueDate: TODAY,
			}),
			pontual({
				title: "Ligar",
				scheduledTime: "09:00",
				lastCompletedDate: TODAY,
			}),
			pontual({ title: "Sem data", scheduledTime: "10:00" }),
			pontual({
				title: "Feita ontem",
				scheduledTime: "11:00",
				lastCompletedDate: "2026-12-13",
			}),
			daily({
				title: "Encerrada",
				scheduledTime: "12:00",
				endedAt: new Date(),
			}),
		]);

		expect(
			agenda.items.map((i) => [
				i.title,
				i.completed,
				i.startMinutes,
				i.endMinutes,
			]),
		).toEqual([
			["Academia", false, at("07:00"), at("07:00")],
			["Ligar", true, at("09:00"), at("09:00")],
			["Reunião", false, at("14:00"), at("15:00")],
		]);
	});

	it("aponta blocos sobrepostos entre pendentes, sem contar as já feitas", () => {
		const { agenda } = plan([
			daily({ title: "A", scheduledTime: "14:00", estimatedMinutes: 60 }),
			daily({ title: "B", scheduledTime: "14:30", estimatedMinutes: 30 }),
			daily({ title: "C", scheduledTime: "15:00" }),
			daily({ title: "D", scheduledTime: "16:00" }),
			daily({ title: "E", scheduledTime: "16:00" }),
			daily({
				title: "Feita",
				scheduledTime: "14:00",
				lastCompletedDate: TODAY,
			}),
		]);

		const overlaps = Object.fromEntries(
			agenda.items.map((i) => [
				i.title,
				i.overlapsWith.map((o) => o.title),
			]),
		);
		expect(overlaps).toEqual({
			A: ["B"],
			B: ["A"],
			C: [],
			D: ["E"],
			E: ["D"],
			Feita: [],
		});
		expect(agenda.conflictCount).toBe(2);
	});

	it("separa as pendentes sem horário, com o foco primeiro, e soma as estimativas", () => {
		const { agenda } = plan([
			daily({ title: "Rotina", estimatedMinutes: 20, order: 1 }),
			pontual({ title: "Foco", focusDate: TODAY, order: 2 }),
			pontual({
				title: "Vence",
				dueDate: TODAY,
				estimatedMinutes: 40,
				order: 0,
			}),
			pontual({ title: "Espera" }),
			daily({ title: "Com horário", scheduledTime: "10:00" }),
		]);

		expect(agenda.unscheduled.items.map((i) => i.title)).toEqual([
			"Foco",
			"Vence",
			"Rotina",
		]);
		expect(agenda.unscheduled.estimatedMinutes).toBe(60);
	});

	describe("agendaAt", () => {
		const agenda = plan([
			daily({
				title: "Feita",
				scheduledTime: "07:00",
				lastCompletedDate: TODAY,
			}),
			daily({
				title: "Passou",
				scheduledTime: "08:00",
				estimatedMinutes: 30,
			}),
			daily({
				title: "Agora",
				scheduledTime: "09:00",
				estimatedMinutes: 60,
			}),
			daily({
				title: "Próxima",
				scheduledTime: "11:00",
				estimatedMinutes: 30,
			}),
			daily({
				title: "Depois",
				scheduledTime: "11:20",
				estimatedMinutes: 40,
			}),
			daily({ title: "Tarde", scheduledTime: "15:00" }),
			daily({ title: "Cabe 90", estimatedMinutes: 90, order: 1 }),
			daily({ title: "Cabe 30", estimatedMinutes: 30, order: 2 }),
			daily({ title: "Sem estimativa", order: 0 }),
		]).agenda;

		it("dá o status de cada tarefa, a atual e a próxima", () => {
			const moment = DayPlanService.agendaAt(agenda, at("09:30"));

			expect(moment.items.map((i) => [i.title, i.status])).toEqual([
				["Feita", "done"],
				["Passou", "passed"],
				["Agora", "now"],
				["Próxima", "next"],
				["Depois", "later"],
				["Tarde", "later"],
			]);
			expect(moment.current?.title).toBe("Agora");
			expect(moment.next).toMatchObject({
				title: "Próxima",
				startsInMinutes: 90,
			});
		});

		it("mostra os intervalos livres de agora até o último bloco e sugere o que cabe, sem repetir", () => {
			const moment = DayPlanService.agendaAt(agenda, at("09:30"));

			expect(
				moment.gaps.map((g) => [
					g.startMinutes,
					g.endMinutes,
					g.minutes,
					g.suggestion?.title,
				]),
			).toEqual([
				[at("10:00"), at("11:00"), 60, "Cabe 30"],
				[at("12:00"), at("15:00"), 180, "Cabe 90"],
			]);
		});

		it("conta o intervalo entre agora e o próximo bloco", () => {
			const moment = DayPlanService.agendaAt(agenda, at("10:30"));

			expect(moment.current).toBeUndefined();
			expect(moment.gaps[0]).toMatchObject({
				startMinutes: at("10:30"),
				endMinutes: at("11:00"),
				minutes: 30,
			});
		});

		it("ignora intervalos curtos e não tem próxima depois do último bloco", () => {
			const moment = DayPlanService.agendaAt(agenda, at("10:50"));
			expect(moment.gaps[0].startMinutes).toBe(at("12:00"));

			const late = DayPlanService.agendaAt(agenda, at("16:00"));
			expect(late.next).toBeUndefined();
			expect(late.gaps).toEqual([]);
		});

		it("uma tarefa sem duração está acontecendo só no minuto em que começa", () => {
			expect(
				DayPlanService.agendaAt(agenda, at("15:00")).current?.title,
			).toBe("Tarde");
			expect(
				DayPlanService.agendaAt(agenda, at("15:01")).items.at(-1)
					?.status,
			).toBe("passed");
		});
	});
});

describe("janela do dia", () => {
	const at = (time: string) => {
		const [h, m] = time.split(":").map(Number);
		return h * 60 + m;
	};
	const workday = { start: "09:00", end: "18:00" };

	it("converte a janela para minutos e fica null sem configuração", () => {
		expect(plan([]).workday).toBeNull();
		expect(
			DayPlanService.calculate({
				todos: [],
				today: TODAY,
				availableMinutes: 240,
				workday,
			}).workday,
		).toEqual({
			start: "09:00",
			end: "18:00",
			startMinutes: at("09:00"),
			endMinutes: at("18:00"),
		});
	});

	it("valida as duas pontas juntas, o formato e a duração mínima", () => {
		const { validateWorkday } = DayPlanService;
		expect(validateWorkday("09:00", "18:00")).toBeNull();
		expect(validateWorkday(null, null)).toBeNull();
		expect(validateWorkday("09:00", null)).toMatch(/início e o fim/);
		expect(validateWorkday(undefined, "18:00")).toMatch(/início e o fim/);
		expect(validateWorkday("9:00", "18:00")).toMatch(/HH:MM/);
		expect(validateWorkday("18:00", "09:00")).toMatch(/30 min/);
		expect(validateWorkday("09:00", "09:20")).toMatch(/30 min/);
	});

	it("compara o que resta da janela com o que falta fazer", () => {
		const result = DayPlanService.calculate({
			todos: [
				daily({ title: "A", estimatedMinutes: 120 }),
				daily({ title: "B", estimatedMinutes: 60 }),
			],
			today: TODAY,
			availableMinutes: 240,
			workday,
		});

		expect(DayPlanService.remainingAt(result, at("07:00"))).toEqual({
			end: "18:00",
			minutesLeft: 540,
			pendingMinutes: 180,
			status: "folgado",
		});
		expect(DayPlanService.remainingAt(result, at("15:00"))).toMatchObject({
			minutesLeft: 180,
			status: "cheio",
		});
		expect(DayPlanService.remainingAt(result, at("16:30"))).toMatchObject({
			minutesLeft: 90,
			status: "sobrecarregado",
		});
		expect(DayPlanService.remainingAt(result, at("19:00"))).toMatchObject({
			minutesLeft: 0,
			status: "sobrecarregado",
		});
		expect(DayPlanService.remainingAt(plan([]), at("15:00"))).toBeNull();
	});

	it("com janela, os intervalos livres começam no início dela e vão até o fim", () => {
		const result = DayPlanService.calculate({
			todos: [
				daily({
					title: "Cedo",
					scheduledTime: "07:00",
					estimatedMinutes: 30,
				}),
				daily({
					title: "Reunião",
					scheduledTime: "10:00",
					estimatedMinutes: 60,
				}),
				daily({
					title: "Noite",
					scheduledTime: "19:00",
					estimatedMinutes: 60,
				}),
				daily({ title: "Sem horário", estimatedMinutes: 120 }),
			],
			today: TODAY,
			availableMinutes: 240,
			workday,
		});

		const gaps = (now: string) =>
			DayPlanService.agendaAt(
				result.agenda,
				at(now),
				result.workday,
			).gaps.map((g) => [
				g.startMinutes,
				g.endMinutes,
				g.suggestion?.title,
			]);

		expect(gaps("06:00")).toEqual([
			[at("09:00"), at("10:00"), undefined],
			[at("11:00"), at("18:00"), "Sem horário"],
		]);
		expect(gaps("17:50")).toEqual([]);
		expect(gaps("19:30")).toEqual([]);
	});
});

describe("DayPlanService.isOverdue", () => {
	const overdue = (todo: DayPlanTodo) =>
		DayPlanService.isOverdue(todo, TODAY);

	it("só considera atrasada a pontual em aberto com prazo antes de hoje", () => {
		expect(overdue(pontual({ dueDate: "2026-12-13" }))).toBe(true);
		expect(overdue(pontual({ dueDate: TODAY }))).toBe(false);
		expect(overdue(pontual({ dueDate: "2026-12-15" }))).toBe(false);
		expect(overdue(pontual())).toBe(false);
	});

	it("ignora concluídas, encerradas e recorrentes, mesmo com horário passado", () => {
		expect(
			overdue(
				pontual({ dueDate: "2026-12-13", lastCompletedDate: TODAY }),
			),
		).toBe(false);
		expect(
			overdue(pontual({ dueDate: "2026-12-13", endedAt: START })),
		).toBe(false);
		expect(overdue(daily({ scheduledTime: "06:00" }))).toBe(false);
	});

	it("aceita prazo nulo, como vem da API", () => {
		expect(
			DayPlanService.isOverdue(
				{ recurrence: "none", dueDate: null },
				TODAY,
			),
		).toBe(false);
	});
});
