import type { TodoDifficulty } from "@/types/todo";

/** Tempo estimado de um Todo pela dificuldade, em minutos. O Todo não guarda duração. */
export const TODO_DIFFICULTY_MINUTES: Record<TodoDifficulty, number> = {
	Trivial: 10,
	Fácil: 15,
	Média: 25,
	Difícil: 45,
};

export function estimateTodoMinutes(difficulty?: string): number {
	return (
		TODO_DIFFICULTY_MINUTES[difficulty as TodoDifficulty] ??
		TODO_DIFFICULTY_MINUTES.Fácil
	);
}
