import { diffDaysBetweenIsoDates } from "@/lib/date-utils";
import {
	type TodoRecurrenceLike,
	isTodoPendingForToday,
} from "@/lib/todo-recurrence";
import {
	compareTodosBySchedule,
	isValidScheduledTime,
	scheduledTimeToMinutes,
} from "@/lib/todo-schedule";

/** Máximo de tarefas de foco por dia: o limite obriga a escolher. */
export const DAY_FOCUS_LIMIT = 3;

/** Limites do tempo livre por dia, em minutos. */
export const MIN_DAILY_AVAILABLE_MINUTES = 30;
export const MAX_DAILY_AVAILABLE_MINUTES = 960;
export const DEFAULT_DAILY_AVAILABLE_MINUTES = 240;

/** Até 80% do tempo livre é folgado; até 100%, cheio; acima, sobrecarregado. */
const FULL_THRESHOLD = 0.8;

export type DayLoadStatus = "folgado" | "cheio" | "sobrecarregado";

export interface DayPlanTodo extends TodoRecurrenceLike {
	id: string;
	title: string;
	dueDate?: string;
	estimatedMinutes?: number;
	/** Horário planejado (HH:MM). */
	scheduledTime?: string;
	focusDate?: string;
	endedAt?: Date | string;
	/** Ordem manual da lista. */
	order?: number;
}

export interface DayPlanItem {
	id: string;
	title: string;
	estimatedMinutes?: number;
	scheduledTime?: string;
	dueDate?: string;
}

export interface DayPlan {
	date: string;
	focusLimit: number;
	/**
	 * Tarefas de foco do dia: primeiro as com horário, em ordem cronológica; depois as demais,
	 * na ordem da lista. `completed` quando já feitas hoje.
	 */
	focus: Array<DayPlanItem & { completed: boolean }>;
	slotsLeft: number;
	load: {
		/** Soma das estimativas do que ainda precisa acontecer hoje. */
		plannedMinutes: number;
		availableMinutes: number;
		/** Tarefas de hoje sem estimativa: não entram na soma (nada é inventado). */
		unestimatedCount: number;
		/** Tarefas que compõem a carga de hoje. */
		taskCount: number;
		percent: number;
		status: DayLoadStatus;
	};
	/** Pontuais pendentes com prazo vencido, da mais atrasada para a menos. */
	overdue: Array<DayPlanItem & { dueDate: string; daysLate: number }>;
	/** Pontuais pendentes que vencem hoje (0) ou amanhã (1). */
	dueSoon: Array<DayPlanItem & { dueDate: string; daysLeft: 0 | 1 }>;
	/** Foco de um dia anterior que continua pendente: mover para hoje ou tirar do foco. */
	carryOver: Array<DayPlanItem & { focusDate: string }>;
	agenda: DayAgenda;
	/** Janela do dia do usuário; null quando não configurada. */
	workday: WorkdayWindow | null;
}

/** Tarefa com horário que faz parte de hoje. Minutos contados da meia-noite de hoje. */
export interface AgendaItem extends DayPlanItem {
	scheduledTime: string;
	startMinutes: number;
	/** Igual ao início quando a tarefa não tem duração; passa de 1440 quando o bloco vira o dia. */
	endMinutes: number;
	completed: boolean;
	isFocus: boolean;
	/** Outras tarefas pendentes cujo bloco se sobrepõe a este. */
	overlapsWith: Array<Pick<DayPlanItem, "id" | "title">>;
}

/** Parte da agenda que não depende da hora atual: calculada no servidor. */
export interface DayAgenda {
	/** Em ordem cronológica, incluindo as já feitas hoje. */
	items: AgendaItem[];
	/** Pendentes de hoje sem horário: foco primeiro, depois a ordem da lista. */
	unscheduled: {
		items: DayPlanItem[];
		estimatedMinutes: number;
	};
	/** Pares de tarefas pendentes com blocos sobrepostos. */
	conflictCount: number;
}

/**
 * done: feita hoje; now: o bloco está acontecendo; next: a próxima a começar;
 * later: começa depois da próxima; passed: o horário passou e ela continua pendente.
 */
export type AgendaStatus = "done" | "now" | "next" | "later" | "passed";

/** Intervalo livre entre agora e o próximo bloco, ou entre dois blocos. */
export interface AgendaGap {
	startMinutes: number;
	endMinutes: number;
	minutes: number;
	/** Primeira tarefa sem horário cuja estimativa cabe no intervalo. */
	suggestion?: DayPlanItem;
}

export interface AgendaMoment {
	items: Array<AgendaItem & { status: AgendaStatus }>;
	current?: AgendaItem;
	next?: AgendaItem & { startsInMinutes: number };
	gaps: AgendaGap[];
}

/** Intervalos livres menores que isto não aparecem. */
export const MIN_AGENDA_GAP_MINUTES = 15;

/** Janela do dia (HH:MM, São Paulo), configurada pelo usuário. */
export interface Workday {
	start: string;
	end: string;
}

/** Janela do dia em minutos desde a meia-noite. */
export interface WorkdayWindow extends Workday {
	startMinutes: number;
	endMinutes: number;
}

/** Menor janela do dia aceita. */
export const MIN_WORKDAY_MINUTES = 30;

/** Quanto resta da janela do dia contra o que ainda falta fazer. */
export interface DayRemaining {
	/** Fim da janela (HH:MM). */
	end: string;
	/** Minutos entre agora (ou o início da janela, se ainda não começou) e o fim. */
	minutesLeft: number;
	/** Estimativas das tarefas de hoje ainda pendentes. */
	pendingMinutes: number;
	status: DayLoadStatus;
}

export interface DayPlanInput {
	todos: DayPlanTodo[];
	/** Dia do plano, AAAA-MM-DD (São Paulo). */
	today: string;
	availableMinutes: number;
	workday?: Workday | null;
}

const toItem = (todo: DayPlanTodo): DayPlanItem => ({
	id: todo.id,
	title: todo.title,
	estimatedMinutes: todo.estimatedMinutes,
	scheduledTime: todo.scheduledTime,
	dueDate: todo.dueDate,
});

function isPontual(todo: DayPlanTodo): boolean {
	return todo.recurrence === "none";
}

/** Pontual em aberto: ainda não concluída. */
function isOpenPontual(todo: DayPlanTodo): boolean {
	return isPontual(todo) && !todo.lastCompletedDate;
}

/**
 * Atrasada: pontual em aberto, não encerrada, com prazo antes de hoje.
 * Recorrentes nunca contam: o período perdido reabre no seguinte.
 */
function isOverdue(
	todo: {
		recurrence: string;
		lastCompletedDate?: string | null;
		dueDate?: string | null;
		endedAt?: Date | string | null;
	},
	today: string,
): boolean {
	if (todo.endedAt || todo.recurrence !== "none" || todo.lastCompletedDate)
		return false;
	return !!todo.dueDate && todo.dueDate < today;
}

/**
 * O que precisa acontecer hoje:
 * - tarefas de foco de hoje ainda pendentes;
 * - recorrentes que vencem hoje (regra de `isTodoPendingForToday`);
 * - pontuais com prazo até hoje.
 * Pontuais sem prazo e fora do foco são lista de espera: não pesam no dia.
 */
function isDueToday(todo: DayPlanTodo, today: string): boolean {
	if (!isTodoPendingForToday(todo, today)) return false;
	if (todo.focusDate === today) return true;
	if (!isPontual(todo)) return true;
	return todo.dueDate !== undefined && todo.dueDate <= today;
}

/** Faz parte de hoje: pendente para hoje (regra de `isDueToday`) ou concluída hoje. */
function isPartOfToday(todo: DayPlanTodo, today: string): boolean {
	return isDueToday(todo, today) || todo.lastCompletedDate === today;
}

/** Blocos se sobrepõem; tarefas sem duração no mesmo horário também. */
function overlaps(a: AgendaItem, b: AgendaItem): boolean {
	if (a.startMinutes === b.startMinutes) return true;
	return a.startMinutes < b.endMinutes && b.startMinutes < a.endMinutes;
}

function buildAgenda(active: DayPlanTodo[], today: string): DayAgenda {
	const items: AgendaItem[] = active
		.filter(
			(todo): todo is DayPlanTodo & { scheduledTime: string } =>
				Boolean(todo.scheduledTime) && isPartOfToday(todo, today),
		)
		.sort(compareTodosBySchedule)
		.map((todo) => {
			const startMinutes = scheduledTimeToMinutes(todo.scheduledTime);
			return {
				...toItem(todo),
				scheduledTime: todo.scheduledTime,
				startMinutes,
				endMinutes: startMinutes + (todo.estimatedMinutes ?? 0),
				completed: !isTodoPendingForToday(todo, today),
				isFocus: todo.focusDate === today,
				overlapsWith: [],
			};
		});

	let conflictCount = 0;
	const pending = items.filter((item) => !item.completed);
	for (let i = 0; i < pending.length; i++) {
		for (let j = i + 1; j < pending.length; j++) {
			if (!overlaps(pending[i], pending[j])) continue;
			conflictCount++;
			pending[i].overlapsWith.push({
				id: pending[j].id,
				title: pending[j].title,
			});
			pending[j].overlapsWith.push({
				id: pending[i].id,
				title: pending[i].title,
			});
		}
	}

	const unscheduled = active
		.filter((todo) => !todo.scheduledTime && isDueToday(todo, today))
		.sort((a, b) => {
			const byFocus =
				Number(b.focusDate === today) - Number(a.focusDate === today);
			return byFocus !== 0 ? byFocus : compareTodosBySchedule(a, b);
		})
		.map(toItem);

	return {
		items,
		unscheduled: {
			items: unscheduled,
			estimatedMinutes: unscheduled.reduce(
				(sum, item) => sum + (item.estimatedMinutes ?? 0),
				0,
			),
		},
		conflictCount,
	};
}

/**
 * A agenda num instante do dia (`nowMinutes`, minutos desde a meia-noite de São Paulo):
 * status de cada tarefa, a que está acontecendo, a próxima e os intervalos livres.
 * Sem janela do dia, os intervalos vão de agora até o último bloco. Com janela, começam
 * no início dela (ou agora, se já começou) e vão até o fim dela, incluindo o tempo depois
 * do último bloco. Tarefas feitas ou cujo horário passou não ocupam tempo.
 */
function agendaAt(
	agenda: DayAgenda,
	nowMinutes: number,
	workday: WorkdayWindow | null = null,
): AgendaMoment {
	const isNow = (item: AgendaItem) =>
		item.startMinutes <= nowMinutes &&
		nowMinutes < Math.max(item.endMinutes, item.startMinutes + 1);

	const pending = agenda.items.filter((item) => !item.completed);
	const current = pending.find(isNow);
	const nextItem = pending.find((item) => item.startMinutes > nowMinutes);

	const items = agenda.items.map((item) => {
		let status: AgendaStatus;
		if (item.completed) status = "done";
		else if (isNow(item)) status = "now";
		else if (item.startMinutes > nowMinutes)
			status = item === nextItem ? "next" : "later";
		else status = "passed";
		return { ...item, status };
	});

	// Blocos que ainda ocupam tempo, já fundidos quando se sobrepõem.
	const busy: Array<{ start: number; end: number }> = [];
	for (const item of pending) {
		// O horário passou e ela continua pendente: não segura mais o tempo.
		if (item.startMinutes <= nowMinutes && !isNow(item)) continue;
		const start = Math.max(item.startMinutes, nowMinutes);
		const end = Math.max(item.endMinutes, start);
		const last = busy[busy.length - 1];
		if (last && start <= last.end) last.end = Math.max(last.end, end);
		else busy.push({ start, end });
	}

	const gaps: AgendaGap[] = [];
	const suggested = new Set<string>();
	const addGap = (startMinutes: number, endMinutes: number) => {
		const minutes = endMinutes - startMinutes;
		if (minutes < MIN_AGENDA_GAP_MINUTES) return;
		const suggestion = agenda.unscheduled.items.find(
			(item) =>
				!suggested.has(item.id) &&
				item.estimatedMinutes !== undefined &&
				item.estimatedMinutes <= minutes,
		);
		if (suggestion) suggested.add(suggestion.id);
		gaps.push({ startMinutes, endMinutes, minutes, suggestion });
	};

	const windowEnd = workday?.endMinutes ?? Number.POSITIVE_INFINITY;
	let cursor = Math.max(nowMinutes, workday?.startMinutes ?? nowMinutes);
	for (const block of busy) {
		if (block.start >= windowEnd) break;
		addGap(cursor, block.start);
		cursor = Math.max(cursor, block.end);
	}
	if (workday) addGap(cursor, workday.endMinutes);

	return {
		items,
		current,
		next: nextItem
			? {
					...nextItem,
					startsInMinutes: nextItem.startMinutes - nowMinutes,
				}
			: undefined,
		gaps,
	};
}

function loadStatus(planned: number, available: number): DayLoadStatus {
	if (planned > available) return "sobrecarregado";
	if (planned > available * FULL_THRESHOLD) return "cheio";
	return "folgado";
}

function toWindow(workday: Workday | null | undefined): WorkdayWindow | null {
	if (!workday) return null;
	return {
		...workday,
		startMinutes: scheduledTimeToMinutes(workday.start),
		endMinutes: scheduledTimeToMinutes(workday.end),
	};
}

/**
 * Valida a janela do dia vinda da configuração: as duas pontas juntas (ou as duas null,
 * para tirar a janela), no formato HH:MM, com o fim ao menos 30 min depois do início.
 * Devolve a mensagem de erro, ou null quando é válida.
 */
function validateWorkday(start: unknown, end: unknown): string | null {
	if (start === null && end === null) return null;
	if (
		start === undefined ||
		end === undefined ||
		start === null ||
		end === null
	)
		return "Informe o início e o fim do dia, ou nenhum dos dois";
	if (!isValidScheduledTime(start) || !isValidScheduledTime(end))
		return "Use o formato HH:MM para o início e o fim do dia";
	if (
		scheduledTimeToMinutes(end) - scheduledTimeToMinutes(start) <
		MIN_WORKDAY_MINUTES
	)
		return `O fim do dia precisa ser ao menos ${MIN_WORKDAY_MINUTES} min depois do início`;
	return null;
}

/**
 * Quanto resta da janela do dia agora, contra as estimativas do que ainda falta hoje.
 * null sem janela configurada.
 */
function remainingAt(
	plan: Pick<DayPlan, "workday" | "load">,
	nowMinutes: number,
): DayRemaining | null {
	const { workday } = plan;
	if (!workday) return null;
	const from = Math.max(nowMinutes, workday.startMinutes);
	const minutesLeft = Math.max(0, workday.endMinutes - from);
	const pendingMinutes = plan.load.plannedMinutes;
	return {
		end: workday.end,
		minutesLeft,
		pendingMinutes,
		status: loadStatus(pendingMinutes, minutesLeft),
	};
}

function calculate({
	todos,
	today,
	availableMinutes,
	workday,
}: DayPlanInput): DayPlan {
	const active = todos.filter((todo) => !todo.endedAt);

	const focus = active
		.filter((todo) => todo.focusDate === today)
		.sort(compareTodosBySchedule)
		.map((todo) => ({
			...toItem(todo),
			completed: !isTodoPendingForToday(todo, today),
		}));

	const dueToday = active.filter((todo) => isDueToday(todo, today));
	const plannedMinutes = dueToday.reduce(
		(sum, todo) => sum + (todo.estimatedMinutes ?? 0),
		0,
	);
	const unestimatedCount = dueToday.filter(
		(todo) => !todo.estimatedMinutes,
	).length;

	const overdue = active
		.filter((todo) => isOverdue(todo, today))
		.map((todo) => ({
			...toItem(todo),
			dueDate: todo.dueDate as string,
			daysLate: diffDaysBetweenIsoDates(todo.dueDate as string, today),
		}))
		.sort((a, b) => b.daysLate - a.daysLate);

	const dueSoon = active.flatMap((todo) => {
		if (!isOpenPontual(todo) || todo.dueDate === undefined) return [];
		const daysLeft = diffDaysBetweenIsoDates(today, todo.dueDate);
		if (daysLeft !== 0 && daysLeft !== 1) return [];
		return [
			{
				...toItem(todo),
				dueDate: todo.dueDate,
				daysLeft: daysLeft as 0 | 1,
			},
		];
	});

	const carryOver = active
		.filter(
			(todo) =>
				todo.focusDate !== undefined &&
				todo.focusDate < today &&
				isTodoPendingForToday(todo, today),
		)
		.map((todo) => ({
			...toItem(todo),
			focusDate: todo.focusDate as string,
		}));

	return {
		date: today,
		focusLimit: DAY_FOCUS_LIMIT,
		focus,
		slotsLeft: Math.max(0, DAY_FOCUS_LIMIT - focus.length),
		load: {
			plannedMinutes,
			availableMinutes,
			unestimatedCount,
			taskCount: dueToday.length,
			percent:
				availableMinutes > 0
					? Math.round((plannedMinutes / availableMinutes) * 100)
					: 0,
			status: loadStatus(plannedMinutes, availableMinutes),
		},
		overdue,
		dueSoon,
		carryOver,
		agenda: buildAgenda(active, today),
		workday: toWindow(workday),
	};
}

/** Uma tarefa pode ser foco do dia se estiver ativa e pendente naquele dia. */
function canBeFocus(todo: DayPlanTodo, today: string): boolean {
	return !todo.endedAt && isTodoPendingForToday(todo, today);
}

export const DayPlanService = {
	calculate,
	canBeFocus,
	agendaAt,
	isDueToday,
	isOverdue,
	remainingAt,
	validateWorkday,
};
