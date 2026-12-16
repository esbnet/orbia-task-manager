export interface TodoLog {
	id: string;
	todoId: string;
	todoTitle: string;
	completedAt: Date;
	difficulty: string;
	tags: string[];
	createdAt: Date;
	/** Dia planejado do que foi concluído (AAAA-MM-DD). */
	scheduledDate?: string;
	/** Horário planejado no momento da conclusão (HH:MM). */
	scheduledTime?: string;
	/** Duração estimada no momento da conclusão. */
	estimatedMinutes?: number;
}
