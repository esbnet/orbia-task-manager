import { useMemo } from "react";

import { getTodayDateInSaoPaulo } from "@/lib/date-utils";
import { type OverviewTodo, computeOverview } from "@/lib/overview-stats";
import { useDayPlan } from "./use-day-plan";
import { useGoals } from "./use-goals";
import { useHabitPeriods } from "./use-habit-periods";
import { useAvailableHabits } from "./use-habits";
import { useTodoLogs } from "./use-todo-logs";
import { useTodos } from "./use-todos";

/**
 * Dados do painel inicial. Usa as mesmas queries do quadro de tarefas, então
 * ir de uma página para a outra reaproveita o cache em vez de buscar de novo.
 */
export function useOverview() {
	const todos = useTodos();
	const habits = useAvailableHabits();
	const goals = useGoals();
	const todoLogs = useTodoLogs();
	const habitPeriods = useHabitPeriods();
	const dayPlan = useDayPlan();

	const overview = useMemo(
		() =>
			computeOverview({
				today: getTodayDateInSaoPaulo(),
				todos: (todos.data ?? []) as unknown as OverviewTodo[],
				habits: habits.data?.availableHabits ?? [],
				todoLogs: todoLogs.data ?? [],
				// Registro de hábito a abandonar é recaída, não conclusão.
				habitEntries: (habitPeriods.data ?? [])
					.filter((period) => period.habit.direction !== "abandonar")
					.flatMap((period) =>
						period.HabitEntry.map((entry) => ({
							habitId: period.habitId,
							timestamp: entry.timestamp,
						})),
					),
				goals: goals.data ?? [],
			}),
		[todos.data, habits.data, goals.data, todoLogs.data, habitPeriods.data],
	);

	const queries = [todos, habits, goals, todoLogs, habitPeriods];

	return {
		overview,
		dayPlan: dayPlan.data,
		isLoading: queries.some((query) => query.isLoading),
		isDayPlanLoading: dayPlan.isLoading,
		hasError: queries.some((query) => query.isError),
		isWeekError: todoLogs.isError || habitPeriods.isError,
		isDayPlanError: dayPlan.isError,
	};
}
