/** Momento do dia em que o servidor envia o lembrete. */
export type ReminderSlot = "morning" | "evening";

/** Inscrição de um aparelho, como o navegador a entrega (PushSubscription.toJSON()). */
export interface PushSubscriptionInput {
	endpoint: string;
	keys: { p256dh: string; auth: string };
	userAgent?: string;
}

export interface StoredPushSubscription {
	id: string;
	endpoint: string;
	p256dh: string;
	auth: string;
}

export interface ReminderTodo {
	id: string;
	title: string;
	recurrence: "none" | "daily" | "weekly" | "monthly" | "custom";
	recurrenceInterval: number | null;
	startDate: Date;
	lastCompletedDate: string | null;
	dueDate: string | null;
	endedAt: Date | null;
	/** Dia (AAAA-MM-DD) em que a tarefa é foco. */
	focusDate?: string | null;
	/** Horário planejado (HH:MM). */
	scheduledTime?: string | null;
	/** Duração estimada, em minutos. */
	estimatedMinutes?: number | null;
	/** Dia e horário (AAAA-MM-DDTHH:MM) do último lembrete antes do horário. */
	reminderSentFor?: string | null;
}

/** Tarefa que vai receber o lembrete antes do horário. */
export interface TaskReminderItem {
	id: string;
	title: string;
	scheduledTime: string;
	estimatedMinutes?: number | null;
	/** Chave gravada em `reminderSentFor` quando o aviso sai. */
	key: string;
}

export interface ReminderHabit {
	id: string;
	title: string;
	/** Só hábitos de adquirir e em andamento entram no lembrete. */
	direction: "adquirir" | "abandonar";
	active: boolean;
	/** Já teve registro hoje (fuso de São Paulo). */
	loggedToday: boolean;
}

/** Meta em andamento ou marco não concluído de uma meta em andamento. */
export interface ReminderDeadline {
	id: string;
	kind: "goal" | "milestone";
	title: string;
	/** Data-alvo no fuso de São Paulo (AAAA-MM-DD). */
	targetDate: string;
}

export interface ReminderInput {
	slot: ReminderSlot;
	/** Hoje no fuso de São Paulo (AAAA-MM-DD). */
	today: string;
	todos: ReminderTodo[];
	habits: ReminderHabit[];
	deadlines: ReminderDeadline[];
}

export interface TaskReminderInput {
	/** Hoje no fuso de São Paulo (AAAA-MM-DD). */
	today: string;
	/** Minutos desde a meia-noite em São Paulo. */
	nowMinutes: number;
	todos: ReminderTodo[];
}

/** Conteúdo da notificação, lido pelo service worker. */
export interface ReminderPayload {
	title: string;
	body: string;
	/** Página aberta ao tocar na notificação. */
	url: string;
	/** Notificações com a mesma tag se substituem no aparelho. */
	tag: string;
}

export interface ReminderRunResult {
	users: number;
	notified: number;
	sent: number;
	removed: number;
	failed: number;
}
