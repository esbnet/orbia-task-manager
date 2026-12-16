export interface TodoLog {
	id: string;
	todoId: string;
	todoTitle: string;
	completedAt: Date;
	difficulty: string;
	tags: string[];
	createdAt: Date;
	/** Horário planejado no momento da conclusão (HH:MM). */
	scheduledTime?: string;
	/** Duração estimada no momento da conclusão. */
	estimatedMinutes?: number;
}
