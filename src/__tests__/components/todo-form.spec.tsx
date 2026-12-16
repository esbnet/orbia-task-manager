import { TodoForm } from "@/components/todo/todo-form";
import type { Todo } from "@/types";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/use-todos", () => ({
	useUpdateTodo: () => ({ mutateAsync: vi.fn() }),
	useDeleteTodo: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock("@/hooks/use-tags", () => ({ useTags: () => ({ tagOptions: [] }) }));
vi.mock("@/components/todo/todo-card", () => ({ TodoCard: () => null }));
vi.mock("@/components/todo/todo-subtask-list", () => ({
	TodoSubtaskList: () => null,
}));

const baseTodo = {
	id: "",
	userId: "",
	title: "",
	observations: "",
	tasks: [],
	tags: [],
	difficulty: "Fácil",
	startDate: new Date("2026-12-15T12:00:00-03:00"),
	recurrence: "none",
	todoType: "pontual",
	createdAt: new Date("2026-12-15T12:00:00-03:00"),
} as unknown as Todo;

describe("TodoForm", () => {
	it("abre como nova tarefa, sem opção de excluir, quando a tarefa não tem id", () => {
		render(<TodoForm todo={baseTodo} open onSubmit={vi.fn()} />);

		expect(
			screen.getByRole("heading", { name: "Nova Tarefa" }),
		).toBeTruthy();
		expect(
			screen.getByText("Preencha os detalhes da nova tarefa"),
		).toBeTruthy();
		expect(screen.queryByText(/Excluir esta tarefa/)).toBeNull();
	});

	it("abre como edição, com opção de excluir, quando a tarefa já existe", () => {
		render(
			<TodoForm todo={{ ...baseTodo, id: "t-1", title: "Ler" }} open />,
		);

		expect(
			screen.getByRole("heading", { name: "Editar Tarefa" }),
		).toBeTruthy();
		expect(screen.getByText("Altere os detalhes da tarefa")).toBeTruthy();
		expect(screen.getByText(/Excluir esta tarefa/)).toBeTruthy();
		expect(screen.getByRole("button", { name: "Cancelar" })).toBeTruthy();
		expect(screen.queryByText("Cancel")).toBeNull();
	});
});
