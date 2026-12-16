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
