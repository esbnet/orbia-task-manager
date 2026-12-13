import {
	type CompletionEvent,
	buildWeeklyReports,
} from "../weekly-report-service";

// Sábado, 13/12/2025, 12:00 em São Paulo (15:00 UTC).
const NOW = new Date("2025-12-13T15:00:00Z");

function event(
	isoUtc: string,
	category = "Tarefas",
	minutes = 30,
): CompletionEvent {
	return { completedAt: new Date(isoUtc), category, minutes };
}

describe("buildWeeklyReports", () => {
	it("gera semanas da mais recente para a mais antiga, com o intervalo no rótulo", () => {
		const reports = buildWeeklyReports([], 2, NOW);

		expect(reports.map((r) => r.week)).toEqual([
			"07/12 – 13/12",
			"30/11 – 06/12",
		]);
	});

	it("semana sem conclusões fica zerada e sem melhor ou pior dia", () => {
		const [week] = buildWeeklyReports([], 1, NOW);

		expect(week).toMatchObject({
			completedTasks: 0,
			totalTime: 0,
			averageDaily: 0,
			bestDay: null,
			worstDay: null,
			topCategories: [],
		});
	});

	it("conta conclusões, tempo, categorias e dias da semana certa", () => {
		const events = [
			// Quarta 10/12: duas conclusões
			event("2025-12-10T13:00:00Z", "Hábitos", 15),
			event("2025-12-10T20:00:00Z", "Tarefas", 30),
			// Sexta 12/12: uma conclusão
			event("2025-12-12T13:00:00Z", "Hábitos", 15),
			// Semana anterior (sexta 05/12)
			event("2025-12-05T13:00:00Z", "Tarefas", 30),
		];

		const [current, previous] = buildWeeklyReports(events, 2, NOW);

		expect(current.completedTasks).toBe(3);
		expect(current.totalTime).toBe(60);
		expect(current.averageDaily).toBe(0.4);
		expect(current.bestDay).toBe("Quarta");
		expect(current.worstDay).toBe("Domingo");
		expect(current.topCategories).toEqual(["Hábitos", "Tarefas"]);
		expect(previous.completedTasks).toBe(1);
	});

	it("usa o dia de São Paulo, não o de UTC", () => {
		// 01:00 UTC de 13/12 ainda é 22:00 de sexta, 12/12, em São Paulo.
		const [week] = buildWeeklyReports(
			[event("2025-12-13T01:00:00Z")],
			1,
			NOW,
		);

		expect(week.bestDay).toBe("Sexta");
	});
});
