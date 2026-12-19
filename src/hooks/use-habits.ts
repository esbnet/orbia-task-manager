import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Habit } from "@/domain/entities/habit";
import type { HabitFormData } from "@/types/habit";
import { useAuthenticatedApi } from "./use-authenticated-api";
import { useSound } from "./use-sound";
import { taskCountKeys } from "./use-task-counts";

// Query keys para melhor organização
export const habitKeys = {
	all: ["habits"] as const,
	lists: () => [...habitKeys.all, "list"] as const,
	list: (filters: Record<string, unknown>) => [...habitKeys.lists(), filters] as const,
	details: () => [...habitKeys.all, "detail"] as const,
	detail: (id: string) => [...habitKeys.details(), id] as const,
	available: () => [...habitKeys.all, "available"] as const,
};

export interface AvailableHabitsResponse {
	availableHabits: Habit[];
	completedInCurrentPeriod: Array<Habit & { nextAvailableAt: Date }>;
	totalHabits: number;
}

export async function fetchAvailableHabits(): Promise<AvailableHabitsResponse> {
	const response = await fetch("/api/habits/available");
	if (!response.ok) {
		throw new Error("Erro ao buscar hábitos disponíveis");
	}
	const data = await response.json();
	return {
		availableHabits: data.availableHabits || [],
		completedInCurrentPeriod: data.completedInCurrentPeriod || [],
		totalHabits: data.totalHabits || 0,
	};
}

// Hook para buscar todos os hábitos
export function useHabits() {
	const { isAuthenticated } = useAuthenticatedApi();

	return useQuery({
		queryKey: habitKeys.lists(),
		queryFn: async (): Promise<Habit[]> => {
			const response = await fetch("/api/habits");
			if (!response.ok) {
				throw new Error("Erro ao buscar hábitos");
			}
			const data = await response.json();
			return data.habits || [];
		},
		enabled: isAuthenticated,
		staleTime: 30 * 1000, // 30 segundos
		refetchOnWindowFocus: true,
	});
}

// Hook para buscar um hábito específico
export function useHabit(id: string) {
	const { isAuthenticated } = useAuthenticatedApi();

	return useQuery({
		queryKey: habitKeys.detail(id),
		queryFn: async (): Promise<Habit | null> => {
			const response = await fetch(`/api/habits/${id}`);
			if (!response.ok) {
				if (response.status === 404) return null;
				throw new Error("Erro ao buscar hábito");
			}
			const data = await response.json();
			return data.habit || null;
		},
		enabled: isAuthenticated && !!id,
		staleTime: 5 * 60 * 1000, // 5 minutos
	});
}

// Hook para buscar hábitos disponíveis
export function useAvailableHabits() {
	const { isAuthenticated } = useAuthenticatedApi();

	return useQuery({
		queryKey: habitKeys.available(),
		queryFn: fetchAvailableHabits,
		enabled: isAuthenticated,
		staleTime: 1 * 60 * 1000, // 1 minuto
	});
}

// Hook para criar hábito
export function useCreateHabit() {
	const queryClient = useQueryClient();
	const { playCreate } = useSound();
	const { assertAuthenticated } = useAuthenticatedApi();

	return useMutation({
		mutationFn: async (data: HabitFormData): Promise<Habit> => {
			assertAuthenticated();
			const response = await fetch("/api/habits", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify(data),
			});

			if (!response.ok) {
				throw new Error("Erro ao criar hábito");
			}

			const result = await response.json();
			return result.habit;
		},
		onSuccess: () => {
			playCreate();
			// Invalidate e refetch da lista de hábitos
			queryClient.invalidateQueries({ queryKey: habitKeys.lists() });
			// Invalidate hábitos disponíveis
			queryClient.invalidateQueries({ queryKey: habitKeys.available() });
			// Invalidate tarefas do dia para atualizar coração
			queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
			// Invalidate cache de contagens de tarefas para atualizar badges de filtro
			queryClient.invalidateQueries({ queryKey: taskCountKeys.counts() });
			// Invalidate cache de metas para atualizar tarefas disponíveis
			queryClient.invalidateQueries({ queryKey: ["goals"] });
			// Invalidate cache de tarefas anexadas
			queryClient.invalidateQueries({ queryKey: ["attached-tasks"] });
			// Invalidate cache de tarefas ativas para atualizar lista no formulário de metas
			queryClient.invalidateQueries({ queryKey: ["active-tasks"] });
		},
	});
}

// Hook para atualizar hábito
export function useUpdateHabit() {
	const queryClient = useQueryClient();
	const { playUpdate } = useSound();
	const { assertAuthenticated } = useAuthenticatedApi();

	return useMutation({
		mutationFn: async ({
			id,
			data,
		}: {
			id: string;
			data: Partial<Habit>;
		}): Promise<Habit> => {
			assertAuthenticated();
			const response = await fetch(`/api/habits/${id}`, {
				method: "PATCH",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ habit: data }),
			});

			if (!response.ok) {
				throw new Error("Erro ao atualizar hábito");
			}

			const result = await response.json();
			return result.habit;
		},
		onSuccess: (data, variables) => {
			playUpdate();
			// Update cache do hábito específico
			queryClient.setQueryData(habitKeys.detail(variables.id), data);
			// Invalidate lista
			queryClient.invalidateQueries({ queryKey: habitKeys.lists() });
			// Invalidate hábitos disponíveis para refletir mudanças de status
			queryClient.invalidateQueries({ queryKey: habitKeys.available() });
			// Invalidate estatísticas múltiplas de hábitos
			queryClient.removeQueries({ queryKey: ["multiple-habit-stats"] });
			// Invalidate estatísticas individuais do hábito atualizado
			queryClient.removeQueries({ queryKey: ["habit-stats", variables.id] });
			// Invalidate tarefas do dia para atualizar coração
			queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
			// Invalidate cache de contagens de tarefas para atualizar badges de filtro
			queryClient.invalidateQueries({ queryKey: taskCountKeys.counts() });
		},
	});
}

// Hook para deletar hábito
export function useDeleteHabit() {
	const queryClient = useQueryClient();
	const { playDelete } = useSound();
	const { assertAuthenticated } = useAuthenticatedApi();

	return useMutation({
		mutationFn: async (id: string): Promise<void> => {
			assertAuthenticated();
			const response = await fetch(`/api/habits?id=${id}`, {
				method: "DELETE",
			});

			if (!response.ok) {
				throw new Error("Erro ao deletar hábito");
			}
		},
		onSuccess: (_, id) => {
			playDelete();
			// Remove do cache
			queryClient.removeQueries({ queryKey: habitKeys.detail(id) });
			// Invalidate lista
			queryClient.invalidateQueries({ queryKey: habitKeys.lists() });
			// Invalidate hábitos disponíveis (usado pelo habit-column)
			queryClient.invalidateQueries({ queryKey: habitKeys.available() });
			// Invalidate estatísticas múltiplas de hábitos
			queryClient.removeQueries({ queryKey: ["multiple-habit-stats"] });
			// Invalidate estatísticas individuais do hábito excluído
			queryClient.removeQueries({ queryKey: ["habit-stats", id] });
			// Invalidate tarefas do dia para atualizar coração
			queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
			// Invalidate cache de contagens de tarefas para atualizar badges de filtro
			queryClient.invalidateQueries({ queryKey: taskCountKeys.counts() });
		},
	});
}

// Hook para completar hábito
export function useCompleteHabit() {
	const queryClient = useQueryClient();
	const { playComplete } = useSound();
	const { assertAuthenticated } = useAuthenticatedApi();

	return useMutation({
		mutationFn: async (id: string): Promise<Habit> => {
			assertAuthenticated();
			const response = await fetch(`/api/habits/${id}/complete`, {
				method: "PATCH",
			});

			if (!response.ok) {
				throw new Error("Erro ao completar hábito");
			}

			const result = await response.json();
			return result.habit;
		},
		onSuccess: (data, id) => {
			playComplete();
			// Update cache
			queryClient.setQueryData(habitKeys.detail(id), data);
			queryClient.invalidateQueries({ queryKey: habitKeys.lists() });
			// Invalidate estatísticas múltiplas de hábitos
			queryClient.removeQueries({ queryKey: ["multiple-habit-stats"] });
			// Invalidate estatísticas individuais do hábito
			queryClient.removeQueries({ queryKey: ["habit-stats", id] });
			// Invalidate tarefas do dia para atualizar coração
			queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
			// Invalidate cache de contagens de tarefas
			queryClient.invalidateQueries({ queryKey: taskCountKeys.counts() });
			// Invalidate cache do gráfico de evolução semanal
			queryClient.invalidateQueries({ queryKey: ["weekly-evolution"] });
		},
	});
}

// Hook para registrar execução de hábito
/**
 * Devolve a resposta de hábitos disponíveis com as execuções de hoje de um
 * hábito trocadas por `todayEntries(atual)`. Usado para refletir o registro
 * no cache antes (e logo depois) da resposta do servidor.
 */
export function withHabitTodayEntries(
	data: AvailableHabitsResponse | undefined,
	habitId: string,
	todayEntries: (current: number) => number,
): AvailableHabitsResponse | undefined {
	if (!data) return data;
	return {
		...data,
		availableHabits: data.availableHabits.map((habit) =>
			habit.id === habitId
				? { ...habit, todayEntries: todayEntries(habit.todayEntries ?? 0) }
				: habit,
		),
	};
}

export function useRegisterHabit() {
	const queryClient = useQueryClient();
	const { playComplete } = useSound();
	const { assertAuthenticated } = useAuthenticatedApi();

	return useMutation({
		mutationFn: async ({
			id,
			note,
		}: {
			id: string;
			note?: string;
		}): Promise<{
			currentCount: number;
			periodCount: number;
			todayCount: number;
			message: string;
		}> => {
			assertAuthenticated();
			const response = await fetch(`/api/habits/${id}/register`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ note }),
			});

			if (!response.ok) {
				throw new Error("Erro ao registrar execução do hábito");
			}

			const result = await response.json();
			return result;
		},
		// Painel "Hábitos hoje" e contagem do dia mudam no clique, sem esperar a rede.
		onMutate: async ({ id }) => {
			await queryClient.cancelQueries({ queryKey: habitKeys.available() });
			const previous = queryClient.getQueryData<AvailableHabitsResponse>(
				habitKeys.available(),
			);
			queryClient.setQueryData<AvailableHabitsResponse | undefined>(
				habitKeys.available(),
				(data) => withHabitTodayEntries(data, id, (count) => count + 1),
			);
			return { previous };
		},
		onError: (_error, _variables, context) => {
			if (context?.previous) {
				queryClient.setQueryData(habitKeys.available(), context.previous);
			}
		},
		onSuccess: (result, variables) => {
			playComplete();
			// Valor oficial do servidor para as execuções de hoje.
			queryClient.setQueryData<AvailableHabitsResponse | undefined>(
				habitKeys.available(),
				(data) =>
					withHabitTodayEntries(data, variables.id, () => result.todayCount),
			);
		},
		onSettled: (_result, _error, variables) => {
			// refetchType "all": também atualiza o que está em cache sem tela aberta
			// (ex.: painel inicial e gráfico dos últimos 7 dias, em outra rota).
			const refetchAll = { refetchType: "all" } as const;
			queryClient.invalidateQueries({ queryKey: habitKeys.detail(variables.id) });
			queryClient.invalidateQueries({ queryKey: habitKeys.lists() });
			queryClient.invalidateQueries({ queryKey: habitKeys.available(), ...refetchAll });
			// Registros dos últimos 7 dias do painel inicial.
			queryClient.invalidateQueries({ queryKey: ["habitPeriods"], ...refetchAll });
			// Estatísticas dos cards ("Hoje: N"). removeQueries não faria os cards já
			// montados buscarem de novo; invalidar faz.
			queryClient.invalidateQueries({ queryKey: ["multiple-habit-stats"] });
			queryClient.invalidateQueries({ queryKey: ["habit-stats", variables.id] });
			queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
			queryClient.invalidateQueries({ queryKey: taskCountKeys.counts() });
			queryClient.invalidateQueries({ queryKey: ["weekly-evolution"] });
			// Tendência rumo ao êxito nas estatísticas, relatórios e indicadores.
			queryClient.invalidateQueries({ queryKey: ["habits-analytics"] });
		},
	});
}
