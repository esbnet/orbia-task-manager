"use client";

import { GoalColumn } from "@/components/goal/goal-column";
import { HabitColumn } from "@/components/habit/habit-column";
import { TodoColumn } from "@/components/todo/todo-column";
import { HabitProvider } from "@/contexts/habit-context-refactored";
import { TagsProvider } from "@/contexts/tags-context";
import { TodoStateProvider } from "@/contexts/todo-state-context";
import { TodoSubtaskProvider } from "@/contexts/todo-subtask-context";
import type { TaskBoardView } from "@/lib/task-board-view";

interface ClientProvidersProps {
	/** Categoria exibida no quadro; uma por vez. */
	view: TaskBoardView;
}

export function ClientProviders({ view }: ClientProvidersProps) {
	return (
		<TagsProvider>
			{view === "habits" && (
				<HabitProvider>
					<HabitColumn />
				</HabitProvider>
			)}
			{view === "todos" && (
				<TodoStateProvider>
					<TodoSubtaskProvider>
						<TodoColumn />
					</TodoSubtaskProvider>
				</TodoStateProvider>
			)}
			{view === "goals" && <GoalColumn />}
		</TagsProvider>
	);
}
