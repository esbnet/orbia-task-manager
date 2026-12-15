import type { Todo } from "@/domain/entities/todo";
import { playAppSound } from "@/lib/sounds";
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

/** POST numa ação de recorrência; lança Error com a mensagem da API em caso de falha. */
async function postRecurrenceAction(
	id: string,
	action: "end-recurrence" | "resume-recurrence",
	fallbackMessage: string,
): Promise<Todo> {
	const response = await fetch(`/api/todos/${id}/${action}`, { method: "POST" });

	if (!response.ok) {
		const errorData = await response.json().catch(() => ({}));
		throw new Error(
			typeof errorData.error === "string" ? errorData.error : fallbackMessage,
		);
	}

	const result = await response.json();
	return result.todo;
}

const END_ERROR = "Erro ao interromper a recorrência";
const RESUME_ERROR = "Erro ao retomar a recorrência";

/**
 * Interrompe a recorrência: a tarefa sai das listas sem contar como concluída.
 * O aviso de sucesso traz "Desfazer", que retoma a tarefa na hora.
 * Fica pendente até as listas recarregarem, para o card não reaparecer com dados antigos.
 */
export function useEndTodoRecurrence() {
	const queryClient = useQueryClient();
	const { assertAuthenticated } = useAuthenticatedApi();

	const undo = async (id: string) => {
		try {
			await postRecurrenceAction(id, "resume-recurrence", RESUME_ERROR);
			toast.success("Recorrência retomada. A tarefa voltou para a lista.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : RESUME_ERROR);
		} finally {
			await refreshTodoQueries(queryClient);
		}
	};

	return useMutation({
		retry: false,
		mutationFn: async (id: string): Promise<Todo> => {
			assertAuthenticated();
			return postRecurrenceAction(id, "end-recurrence", END_ERROR);
		},
		onSuccess: async (_todo, id) => {
			void playAppSound("archive");
			toast.success("Recorrência interrompida. A tarefa saiu da lista.", {
				duration: 8000,
				action: { label: "Desfazer", onClick: () => void undo(id) },
			});
			await refreshTodoQueries(queryClient);
		},
		onError: async (error) => {
			toast.error(error.message || END_ERROR);
			await refreshTodoQueries(queryClient);
		},
	});
}

/** Desfaz a interrupção: a tarefa volta às listas com a mesma recorrência. */
export function useResumeTodoRecurrence() {
	const queryClient = useQueryClient();
	const { assertAuthenticated } = useAuthenticatedApi();

	return useMutation({
		retry: false,
		mutationFn: async (id: string): Promise<Todo> => {
			assertAuthenticated();
			return postRecurrenceAction(id, "resume-recurrence", RESUME_ERROR);
		},
		onSuccess: async () => {
			void playAppSound("update");
			toast.success("Recorrência retomada. A tarefa voltou para a lista.");
			await refreshTodoQueries(queryClient);
		},
		onError: async (error) => {
			toast.error(error.message || RESUME_ERROR);
			await refreshTodoQueries(queryClient);
		},
	});
}
