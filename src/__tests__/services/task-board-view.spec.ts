import { describe, expect, it } from "vitest";

import {
	parseTaskBoardView,
	resolveTaskBoardView,
	taskBoardViewToParam,
} from "@/lib/task-board-view";

describe("categoria do quadro de tarefas", () => {
	it("lê os valores em português do endereço", () => {
		expect(parseTaskBoardView("habitos")).toBe("habits");
		expect(parseTaskBoardView("Tarefas")).toBe("todos");
		expect(parseTaskBoardView(" metas ")).toBe("goals");
	});

	it("aceita o valor interno, como o gravado no cookie", () => {
		expect(parseTaskBoardView("goals")).toBe("goals");
	});

	it("ignora valores desconhecidos, inclusive o antigo 'todas'", () => {
		expect(parseTaskBoardView("todas")).toBeNull();
		expect(parseTaskBoardView("all")).toBeNull();
		expect(parseTaskBoardView("")).toBeNull();
		expect(parseTaskBoardView(undefined)).toBeNull();
	});

	it("prioriza o endereço, depois o cookie, depois Tarefas", () => {
		expect(resolveTaskBoardView("metas", "habits")).toBe("goals");
		expect(resolveTaskBoardView("", "habits")).toBe("habits");
		expect(resolveTaskBoardView("xyz", "xyz")).toBe("todos");
		expect(resolveTaskBoardView(undefined, undefined)).toBe("todos");
	});

	it("escreve o valor em português para o endereço", () => {
		expect(taskBoardViewToParam("habits")).toBe("habitos");
		expect(taskBoardViewToParam("todos")).toBe("tarefas");
		expect(taskBoardViewToParam("goals")).toBe("metas");
	});
});
