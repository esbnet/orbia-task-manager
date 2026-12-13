import type { Todo } from "@/domain/entities/todo";
import {
	type QueryClient,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuthenticatedApi } from "./use-authenticated-api";
import { useSound } from "./use-sound";
import { taskCountKeys } from "./use-task-counts";
import { todoKeys } from "./use-todos";

// Hook unificado que usa o mesmo endpoint toggle para completar/descompletar

// Aguarda o recarregamento das listas: enquanto isso a mutation segue pendente
// e o botão continua desativado, evitando um segundo clique sobre dados antigos.
function refreshTodoQueries(queryClient: QueryClient) {
	return Promise.all([
		queryClient.invalidateQueries({ queryKey: todoKeys.all }),
		queryClient.invalidateQueries({ queryKey: taskCountKeys.counts() }),
		queryClient.invalidateQueries({ queryKey: ["today-tasks"] }),
		queryClient.invalidateQueries({ queryKey: ["weekly-evolution"] }),
	]);
}

export function useCompleteTodo() {
	const queryClient = useQueryClient();
	const { playComplete } = useSound();
	const { assertAuthenticated } = useAuthenticatedApi();

	return useMutation({
		// Concluir não é idempotente: repetir a requisição gera log duplicado ou erro.
		retry: false,
		mutationFn: async (todo: Todo): Promise<Todo> => {
			assertAuthenticated();
			const endpoint = todo.todoType.isPontual()
				? `/api/todos/${todo.id}/complete-pontual`
				: `/api/todos/${todo.id}/complete`;

			const response = await fetch(endpoint, {
				method: "POST",
			});

			if (!response.ok) {
				const errorData = await response.json().catch(() => ({}));
				throw new Error(errorData.error || "Erro ao completar tarefa");
			}

			const result = await response.json();
			return result.todo;
		},
		onSuccess: async (updatedTodo) => {
			playComplete();
			queryClient.setQueryData(todoKeys.detail(updatedTodo.id), updatedTodo);

			toast.success("Tarefa concluída com sucesso!");
			await refreshTodoQueries(queryClient);
		},
		onError: async (error) => {
			toast.error(error.message || "Erro ao completar tarefa");
			await refreshTodoQueries(queryClient);
		},
	});
}

export function useIncompleteTodo() {
	const queryClient = useQueryClient();
	const { playUpdate } = useSound();
	const { assertAuthenticated } = useAuthenticatedApi();

	return useMutation({
		// O endpoint alterna o estado: repetir a requisição desfaria a ação.
		retry: false,
		mutationFn: async (id: string): Promise<Todo> => {
			assertAuthenticated();
			const response = await fetch(`/api/todos/${id}/complete`, {
				method: "POST",
			});

			if (!response.ok) {
				const errorData = await response.json().catch(() => ({}));
				throw new Error(errorData.error || "Erro ao desmarcar tarefa");
			}

			const result = await response.json();
			return result.todo;
		},
		onSuccess: async (updatedTodo) => {
			playUpdate();
			queryClient.setQueryData(todoKeys.detail(updatedTodo.id), updatedTodo);

			toast.success("Tarefa desmarcada com sucesso!");
			await refreshTodoQueries(queryClient);
		},
		onError: async (error) => {
			toast.error(error.message || "Erro ao desmarcar tarefa");
			await refreshTodoQueries(queryClient);
		},
	});
}

/**
 * Interrompe a recorrência: a tarefa sai das listas sem contar como concluída.
 * Fica pendente até as listas recarregarem, para o card não reaparecer com dados antigos.
 */
export function useEndTodoRecurrence() {
	const queryClient = useQueryClient();
	const { assertAuthenticated } = useAuthenticatedApi();

	return useMutation({
		retry: false,
		mutationFn: async (id: string): Promise<Todo> => {
			assertAuthenticated();
			const response = await fetch(`/api/todos/${id}/end-recurrence`, {
				method: "POST",
			});

			if (!response.ok) {
				const errorData = await response.json().catch(() => ({}));
				throw new Error(
					typeof errorData.error === "string"
						? errorData.error
						: "Erro ao interromper a recorrência",
				);
			}

			const result = await response.json();
			return result.todo;
		},
		onSuccess: async () => {
			toast.success("Recorrência interrompida. A tarefa saiu da lista.");
			await refreshTodoQueries(queryClient);
		},
		onError: async (error) => {
			toast.error(error.message || "Erro ao interromper a recorrência");
			await refreshTodoQueries(queryClient);
		},
	});
}
