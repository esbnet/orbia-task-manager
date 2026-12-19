import {
	type OverviewInput,
	type OverviewTodo,
	addDaysToIsoDate,
	computeOverview,
} from "@/lib/overview-stats";
import type { GoalWithProgress } from "@/types/goal";
import { describe, expect, it } from "vitest";

const TODAY = "2026-12-14"; // segunda-feira
const START = new Date("2026-12-01T12:00:00-03:00");

let nextId = 1;
function todo(overrides: Partial<OverviewTodo> = {}): OverviewTodo {
	return {
		id: `t-${nextId++}`,
		title: "Tarefa",
		recurrence: "none",
		startDate: START,
		...overrides,
	};
}

function goal(overrides: Partial<GoalWithProgress> = {}): GoalWithProgress {
	return {
		id: `g-${nextId++}`,
		userId: "u1",
		title: "Meta",
		description: "",
		targetDate: new Date("2026-12-31T12:00:00-03:00"),
		status: "IN_PROGRESS",
		priority: "MEDIUM",
		category: "PERSONAL",
		tags: [],
		createdAt: START,
		updatedAt: START,
		...overrides,
	};
}

function input(overrides: Partial<OverviewInput> = {}): OverviewInput {
	return {
		today: TODAY,
		todos: [],
		habits: [],
		todoLogs: [],
		habitEntries: [],
		goals: [],
		...overrides,
	};
}

describe("computeOverview", () => {
	describe("progresso de hoje", () => {
		it("soma tarefas pendentes, feitas hoje e hábitos registrados hoje", () => {
			const overview = computeOverview(
				input({
					todos: [
						todo(),
						todo({ recurrence: "daily", lastCompletedDate: TODAY }),
						todo({ lastCompletedDate: "2026-12-10" }),
					],
					habits: [
						{ todayEntries: 0, direction: "adquirir" },
						{ todayEntries: 1, direction: "adquirir" },
						{ todayEntries: 3, direction: "adquirir" },
					],
				}),
			);

			expect(overview.today).toMatchObject({
				todosDone: 1,
				todosTotal: 2,
				habitsDone: 2,
				habitsTotal: 3,
				done: 3,
				total: 5,
				percent: 60,
			});
			expect(overview.pendingTodos).toHaveLength(1);
		});

		it("não conta hábitos a abandonar, em que o registro é uma recaída", () => {
			const overview = computeOverview(
				input({
					habits: [
						{ todayEntries: 1, direction: "adquirir" },
						{ todayEntries: 2, direction: "abandonar" },
						{ todayEntries: 0, direction: "abandonar" },
					],
				}),
			);

			expect(overview.today).toMatchObject({
				habitsDone: 1,
				habitsTotal: 1,
			});
		});

		it("fica em 0% quando não há nada para hoje", () => {
			expect(computeOverview(input()).today.percent).toBe(0);
		});

		it("não conta tarefa que só começa depois de hoje", () => {
			const overview = computeOverview(
				input({
					todos: [
						todo({
							startDate: new Date("2026-12-20T12:00:00-03:00"),
						}),
					],
				}),
			);
			expect(overview.today.todosTotal).toBe(0);
		});
	});

	describe("últimos 7 dias", () => {
		it("agrupa conclusões por dia de São Paulo, terminando hoje", () => {
			const overview = computeOverview(
				input({
					todoLogs: [
						// 23h30 em São Paulo ainda é o dia 13, embora já seja dia 14 em UTC.
						{ completedAt: "2026-12-14T02:30:00Z" },
						{ completedAt: "2026-12-14T15:00:00Z" },
					],
					habitEntries: [
						{ habitId: "h1", timestamp: "2026-12-14T12:00:00Z" },
						{ habitId: "h1", timestamp: "2026-12-08T12:00:00Z" },
						// Fora da janela: 8 dias atrás.
						{ habitId: "h1", timestamp: "2026-12-06T12:00:00Z" },
					],
				}),
			);

			const { days } = overview.week;
			expect(days).toHaveLength(7);
			expect(days[0]).toMatchObject({ date: "2026-12-08", label: "Ter" });
			expect(days[6]).toMatchObject({
				date: TODAY,
				label: "Seg",
				isToday: true,
				todos: 1,
				habits: 1,
				total: 2,
			});
			expect(days[5]).toMatchObject({ date: "2026-12-13", todos: 1 });
			expect(overview.week.total).toBe(4);
			expect(overview.week.activeDays).toBe(3);
			expect(overview.week.average).toBe(0.6);
			expect(overview.week.best?.date).toBe(TODAY);
		});

		it("conta cada hábito uma vez por dia, mesmo com vários registros", () => {
			const overview = computeOverview(
				input({
					habitEntries: [
						{ habitId: "h1", timestamp: "2026-12-14T12:00:00Z" },
						{ habitId: "h1", timestamp: "2026-12-14T15:00:00Z" },
						{ habitId: "h1", timestamp: "2026-12-14T18:00:00Z" },
						{ habitId: "h2", timestamp: "2026-12-14T13:00:00Z" },
						{ habitId: "h1", timestamp: "2026-12-13T12:00:00Z" },
					],
				}),
			);

			const { days } = overview.week;
			expect(days[6]).toMatchObject({ date: TODAY, habits: 2 });
			expect(days[5]).toMatchObject({ date: "2026-12-13", habits: 1 });
			expect(overview.week.total).toBe(3);
		});

		it("não aponta melhor dia quando a semana está vazia", () => {
			expect(computeOverview(input()).week.best).toBeNull();
		});
	});

	describe("metas", () => {
		it("conta ativas, atrasadas e ordena pelo prazo mais próximo", () => {
			const overview = computeOverview(
				input({
					goals: [
						goal({
							title: "Longe",
							targetDate: new Date("2027-03-01T12:00:00-03:00"),
							progress: {
								percent: 40,
								completedMilestones: 2,
								totalMilestones: 5,
								expectedByToday: 2,
								overdueMilestones: 0,
								timeElapsedPercent: 30,
								pace: "no-ritmo",
								readyToComplete: false,
							},
						}),
						goal({
							title: "Atrasada",
							targetDate: new Date("2026-12-10T12:00:00-03:00"),
						}),
						goal({
							title: "Concluída",
							status: "COMPLETED",
							finishedAt: new Date("2026-12-12T12:00:00-03:00"),
						}),
						goal({
							title: "Concluída antes",
							status: "COMPLETED",
							finishedAt: new Date("2026-11-01T12:00:00-03:00"),
						}),
					],
				}),
			);

			expect(overview.goals.active).toBe(2);
			expect(overview.goals.overdue).toBe(1);
			expect(overview.goals.averagePercent).toBe(40);
			expect(overview.goals.completedThisWeek).toBe(1);
			expect(overview.goals.upcoming.map((g) => g.title)).toEqual([
				"Atrasada",
				"Longe",
			]);
			expect(overview.goals.upcoming[0].daysLeft).toBe(-4);
		});

		it("deixa a média vazia quando nenhuma meta tem etapas", () => {
			const overview = computeOverview(input({ goals: [goal()] }));
			expect(overview.goals.averagePercent).toBeNull();
		});
	});
});

describe("addDaysToIsoDate", () => {
	it("atravessa meses e anos", () => {
		expect(addDaysToIsoDate("2026-12-30", 3)).toBe("2027-01-02");
		expect(addDaysToIsoDate("2026-03-01", -1)).toBe("2026-02-28");
	});
});
