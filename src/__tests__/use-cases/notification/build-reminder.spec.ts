import type {
	ReminderDeadline,
	ReminderHabit,
	ReminderInput,
	ReminderTodo,
} from "@/modules/notification/types";
import {
	buildReminder,
	buildTaskReminder,
	selectTaskReminders,
	taskReminderKey,
} from "@/modules/notification/use-cases";
import { describe, expect, it } from "vitest";

const TODAY = "2026-12-16";

function todo(overrides: Partial<ReminderTodo>): ReminderTodo {
	return {
		id: overrides.title ?? "t",
		title: "Tarefa",
		recurrence: "none",
		recurrenceInterval: null,
		startDate: new Date("2026-12-01T12:00:00-03:00"),
		lastCompletedDate: null,
		dueDate: null,
		endedAt: null,
		...overrides,
	};
}

function habit(overrides: Partial<ReminderHabit>): ReminderHabit {
	return {
		id: overrides.title ?? "h",
		title: "Hábito",
		direction: "adquirir",
		active: true,
		loggedToday: false,
		...overrides,
	};
}

function input(overrides: Partial<ReminderInput>): ReminderInput {
	return {
		slot: "morning",
		today: TODAY,
		todos: [],
		habits: [],
		deadlines: [],
		...overrides,
	};
}

describe("buildReminder", () => {
	it("não envia nada quando não há o que avisar", () => {
		expect(buildReminder(input({}))).toBeNull();
		expect(buildReminder(input({ slot: "evening" }))).toBeNull();
	});

	it("de manhã lista atrasadas (mais antiga primeiro), o que vence hoje e recorrentes do dia", () => {
		const reminder = buildReminder(
			input({
				todos: [
					todo({ title: "Relatório", dueDate: "2026-12-15" }),
					todo({ title: "Imposto", dueDate: "2026-12-10" }),
					todo({ title: "Pagar conta", dueDate: TODAY }),
					todo({
						title: "Feita",
						dueDate: "2026-12-10",
						lastCompletedDate: "2026-12-11",
					}),
					todo({
						title: "Encerrada",
						dueDate: "2026-12-10",
						endedAt: new Date(),
					}),
					todo({ title: "Checar e-mail", recurrence: "daily" }),
				],
			}),
		);

		expect(reminder?.title).toBe("Bom dia! Seu dia no Orbia");
		expect(reminder?.url).toBe("/tasks");
		expect(reminder?.tag).toBe(`orbia-morning-${TODAY}`);
		expect(reminder?.body.split("\n")).toEqual([
			"⚠️ 2 tarefas atrasadas: Imposto, Relatório",
			"📅 1 vence hoje: Pagar conta",
			"🔁 1 recorrente para hoje: Checar e-mail",
		]);
	});

	it("de manhã abre com a agenda em ordem de horário e não repete essas tarefas nas outras linhas", () => {
		const reminder = buildReminder(
			input({
				todos: [
					todo({
						title: "Dentista",
						dueDate: TODAY,
						scheduledTime: "14:00",
					}),
					todo({
						title: "Academia",
						recurrence: "daily",
						scheduledTime: "07:00",
					}),
					todo({
						title: "Ligar",
						focusDate: TODAY,
						scheduledTime: "10:00",
					}),
					todo({ title: "Sem data", scheduledTime: "09:00" }),
					todo({
						title: "Feita",
						recurrence: "daily",
						scheduledTime: "08:00",
						lastCompletedDate: TODAY,
					}),
					todo({ title: "Pagar conta", dueDate: TODAY }),
					todo({ title: "Checar e-mail", recurrence: "daily" }),
				],
			}),
		);

		expect(reminder?.body.split("\n")).toEqual([
			"🕑 Agenda: 07:00 Academia, 10:00 Ligar e mais 1",
			"📅 1 vence hoje: Pagar conta",
			"🔁 1 recorrente para hoje: Checar e-mail",
		]);
	});

	it("resume com 'e mais N' quando há muitos títulos", () => {
		const reminder = buildReminder(
			input({
				todos: ["A", "B", "C", "D"].map((title) =>
					todo({ title, dueDate: "2026-12-14" }),
				),
			}),
		);
		expect(reminder?.body).toBe("⚠️ 4 tarefas atrasadas: A, B e mais 2");
	});

	it("não lembra recorrente já feita hoje nem fora do dia previsto", () => {
		const reminder = buildReminder(
			input({
				todos: [
					todo({
						title: "Diária feita",
						recurrence: "daily",
						lastCompletedDate: TODAY,
					}),
					// Semanal iniciada numa terça (01/12): quarta (16/12) não é dia dela.
					todo({ title: "Semanal", recurrence: "weekly" }),
				],
			}),
		);
		expect(reminder).toBeNull();
	});

	it("de manhã inclui metas e marcos vencidos ou nos próximos 3 dias", () => {
		const deadlines: ReminderDeadline[] = [
			{
				id: "1",
				kind: "goal",
				title: "Maratona",
				targetDate: "2026-12-30",
			},
			{
				id: "2",
				kind: "milestone",
				title: "Treino longo",
				targetDate: "2026-12-17",
			},
			{
				id: "3",
				kind: "milestone",
				title: "Inscrição",
				targetDate: "2026-12-14",
			},
			{ id: "4", kind: "goal", title: "Livro", targetDate: "2026-12-19" },
		];
		const reminder = buildReminder(input({ deadlines }));
		expect(reminder?.body).toBe(
			"🎯 marco Inscrição venceu, marco Treino longo vence amanhã e mais 1",
		);
	});

	it("no fim da tarde lista o que falta hoje, o que vence amanhã, hábitos e atrasadas", () => {
		const reminder = buildReminder(
			input({
				slot: "evening",
				todos: [
					todo({ title: "Pagar conta", dueDate: TODAY }),
					todo({ title: "Checar e-mail", recurrence: "daily" }),
					todo({ title: "Reunião", dueDate: "2026-12-17" }),
					todo({ title: "Imposto", dueDate: "2026-12-10" }),
				],
				habits: [
					habit({ title: "Ler" }),
					habit({ title: "Meditar", loggedToday: true }),
					habit({ title: "Fumar", direction: "abandonar" }),
					habit({ title: "Pausado", active: false }),
				],
			}),
		);

		expect(reminder?.title).toBe("Fim de tarde: o que falta hoje");
		expect(reminder?.tag).toBe(`orbia-evening-${TODAY}`);
		expect(reminder?.body.split("\n")).toEqual([
			"⏳ 2 pendentes para hoje: Pagar conta, Checar e-mail",
			"📅 1 vence amanhã: Reunião",
			"🌱 1 hábito sem registro hoje: Ler",
			"⚠️ 1 tarefa continua atrasada",
		]);
	});

	it("no fim da tarde não repete metas", () => {
		const reminder = buildReminder(
			input({
				slot: "evening",
				deadlines: [
					{
						id: "1",
						kind: "goal",
						title: "Maratona",
						targetDate: TODAY,
					},
				],
			}),
		);
		expect(reminder).toBeNull();
	});
});

describe("lembrete antes do horário", () => {
	const at = (time: string) => {
		const [h, m] = time.split(":").map(Number);
		return h * 60 + m;
	};
	const select = (todos: ReminderTodo[], now: string) =>
		selectTaskReminders({ today: TODAY, nowMinutes: at(now), todos });

	it("avisa de 10 min antes até 10 min depois do horário", () => {
		const reuniao = todo({
			title: "Reunião",
			dueDate: TODAY,
			scheduledTime: "14:00",
		});

		expect(select([reuniao], "13:49")).toEqual([]);
		expect(select([reuniao], "13:50")).toHaveLength(1);
		expect(select([reuniao], "14:10")).toHaveLength(1);
		expect(select([reuniao], "14:11")).toEqual([]);
	});

	it("não repete o aviso do mesmo dia e horário, mas avisa de novo se o horário mudar", () => {
		const avisada = todo({
			title: "Reunião",
			dueDate: TODAY,
			scheduledTime: "14:00",
			reminderSentFor: taskReminderKey(TODAY, "14:00"),
		});
		const remarcada = { ...avisada, scheduledTime: "14:05" };
		const deOntem = todo({
			title: "Academia",
			recurrence: "daily",
			scheduledTime: "14:00",
			reminderSentFor: taskReminderKey("2026-12-15", "14:00"),
		});

		expect(select([avisada], "13:55")).toEqual([]);
		expect(select([remarcada, deOntem], "13:55")).toEqual([
			expect.objectContaining({
				title: "Academia",
				key: "2026-12-16T14:00",
			}),
			expect.objectContaining({
				title: "Reunião",
				key: "2026-12-16T14:05",
			}),
		]);
	});

	it("só avisa o que está pendente e marcado para hoje", () => {
		const todos = [
			todo({ title: "Foco", focusDate: TODAY, scheduledTime: "14:00" }),
			todo({
				title: "Vence hoje",
				dueDate: TODAY,
				scheduledTime: "14:00",
			}),
			todo({
				title: "Diária",
				recurrence: "daily",
				scheduledTime: "14:00",
			}),
			todo({ title: "Sem data", scheduledTime: "14:00" }),
			todo({
				title: "Atrasada",
				dueDate: "2026-12-10",
				scheduledTime: "14:00",
			}),
			todo({
				title: "Atrasada no foco",
				dueDate: "2026-12-10",
				focusDate: TODAY,
				scheduledTime: "14:00",
			}),
			todo({
				title: "Feita",
				recurrence: "daily",
				scheduledTime: "14:00",
				lastCompletedDate: TODAY,
			}),
			todo({
				title: "Encerrada",
				recurrence: "daily",
				scheduledTime: "14:00",
				endedAt: new Date(),
			}),
			todo({ title: "Sem horário", dueDate: TODAY }),
		];

		expect(select(todos, "13:55").map((t) => t.title)).toEqual([
			"Foco",
			"Vence hoje",
			"Diária",
			"Atrasada no foco",
		]);
	});

	it("uma tarefa vira o título da notificação, com o bloco e quanto falta", () => {
		const items = select(
			[
				todo({
					title: "Reunião",
					dueDate: TODAY,
					scheduledTime: "14:00",
					estimatedMinutes: 60,
				}),
			],
			"13:52",
		);

		expect(buildTaskReminder(items, at("13:52"), TODAY)).toEqual({
			title: "Reunião",
			body: "🕑 14:00–15:00 · em 8 min",
			url: "/tasks",
			tag: "orbia-task-2026-12-16-14:00",
		});
		expect(buildTaskReminder(items, at("14:00"), TODAY)?.body).toBe(
			"🕑 14:00–15:00 · agora",
		);
		expect(buildTaskReminder(items, at("14:03"), TODAY)?.body).toBe(
			"🕑 14:00–15:00 · começou há 3 min",
		);
	});

	it("várias tarefas viram uma linha cada, em ordem de horário", () => {
		const items = select(
			[
				todo({ title: "B", dueDate: TODAY, scheduledTime: "14:05" }),
				todo({ title: "A", dueDate: TODAY, scheduledTime: "14:00" }),
			],
			"13:58",
		);

		expect(buildTaskReminder(items, at("13:58"), TODAY)).toMatchObject({
			title: "🕑 2 tarefas começando",
			body: "14:00 A · em 2 min\n14:05 B · em 7 min",
		});
		expect(buildTaskReminder([], at("13:58"), TODAY)).toBeNull();
	});
});
