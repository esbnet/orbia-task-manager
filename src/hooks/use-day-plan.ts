import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { DayPlan } from "@/lib/day-plan-display";
import { playAppSound } from "@/lib/sounds";
import { useAuthenticatedApi } from "./use-authenticated-api";
import { todoKeys } from "./use-todos";
import { userConfigKeys } from "./use-user-config";

/** Fica sob `todoKeys.all`: qualquer mudança nas tarefas recarrega o plano. */
export const dayPlanKey = [...todoKeys.all, "day-plan"] as const;

async function readError(response: Response, fallback: string): Promise<Error> {
	const data = await response.json().catch(() => null);
	return new Error(typeof data?.error === "string" ? data.error : fallback);
}

export function useDayPlan() {
	const { isAuthenticated } = useAuthenticatedApi();

	return useQuery({
		queryKey: dayPlanKey,
		queryFn: async (): Promise<DayPlan> => {
			const response = await fetch("/api/todos/day-plan");
			if (!response.ok)
				throw await readError(
					response,
					"Erro ao carregar o plano do dia",
				);
			const data = await response.json();
			return data.plan;
		},
		enabled: isAuthenticated,
		staleTime: 30 * 1000,
		refetchOnWindowFocus: true,
	});
}

/** Põe (`focus: true`) ou tira (`focus: false`) uma tarefa do foco do dia. */
export function useToggleTodoFocus() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async ({ id, focus }: { id: string; focus: boolean }) => {
			const response = await fetch(
				`/api/todos/${encodeURIComponent(id)}/focus`,
				{
					method: focus ? "POST" : "DELETE",
				},
			);
			if (!response.ok) {
				throw await readError(
					response,
					focus
						? "Erro ao pôr a tarefa no foco"
						: "Erro ao tirar a tarefa do foco",
				);
			}
			const data = await response.json();
			return data.todo;
		},
		retry: false,
		onSuccess: () => {
			void playAppSound("update");
			return queryClient.invalidateQueries({ queryKey: todoKeys.all });
		},
		onError: (error) => toast.error(error.message),
	});
}

/** Atualiza o tempo livre por dia (minutos) usado na carga do plano do dia. */
export function useUpdateDailyAvailableMinutes() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (minutes: number) => {
			const response = await fetch("/api/user/config", {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ dailyAvailableMinutes: minutes }),
			});
			if (!response.ok)
				throw await readError(response, "Erro ao salvar o tempo livre");
		},
		retry: false,
		onSuccess: () => {
			void playAppSound("update");
			return Promise.all([
				queryClient.invalidateQueries({ queryKey: dayPlanKey }),
				queryClient.invalidateQueries({ queryKey: userConfigKeys.all }),
			]);
		},
		onError: (error) => toast.error(error.message),
	});
}

/** Define (`{ start, end }` em HH:MM) ou tira (`null`) a janela do dia do plano. */
export function useUpdateWorkday() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (workday: { start: string; end: string } | null) => {
			const response = await fetch("/api/user/config", {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					workdayStart: workday?.start ?? null,
					workdayEnd: workday?.end ?? null,
				}),
			});
			if (!response.ok)
				throw await readError(response, "Erro ao salvar o horário do dia");
		},
		retry: false,
		onSuccess: () => {
			void playAppSound("update");
			return Promise.all([
				queryClient.invalidateQueries({ queryKey: dayPlanKey }),
				queryClient.invalidateQueries({ queryKey: userConfigKeys.all }),
			]);
		},
		onError: (error) => toast.error(error.message),
	});
}
