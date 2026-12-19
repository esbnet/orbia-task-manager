/**
 * Categoria exibida no quadro de tarefas (/tasks): uma por vez, para dar foco.
 * A escolha vai no endereço (`?ver=habitos|tarefas|metas`) e a última usada fica
 * num cookie, para o servidor já renderizar a categoria certa na próxima visita.
 */

export type TaskBoardView = "habits" | "todos" | "goals";

export const TASK_BOARD_VIEWS: readonly TaskBoardView[] = [
	"habits",
	"todos",
	"goals",
];

export const DEFAULT_TASK_BOARD_VIEW: TaskBoardView = "todos";

/** Nome do parâmetro de endereço e valor de cada categoria, em português. */
export const TASK_BOARD_VIEW_PARAM = "ver";
export const TASK_BOARD_VIEW_COOKIE = "orbia-task-view";

const PARAM_BY_VIEW: Record<TaskBoardView, string> = {
	habits: "habitos",
	todos: "tarefas",
	goals: "metas",
};

export function taskBoardViewToParam(view: TaskBoardView): string {
	return PARAM_BY_VIEW[view];
}

/** Lê um valor do endereço ou do cookie; devolve null se não for uma categoria. */
export function parseTaskBoardView(
	value: string | null | undefined,
): TaskBoardView | null {
	if (!value) return null;
	const normalized = value.trim().toLowerCase();
	for (const view of TASK_BOARD_VIEWS) {
		if (normalized === PARAM_BY_VIEW[view] || normalized === view) {
			return view;
		}
	}
	return null;
}

/** O endereço tem prioridade; depois a última categoria usada; depois Tarefas. */
export function resolveTaskBoardView(
	param: string | null | undefined,
	cookie: string | null | undefined,
): TaskBoardView {
	return (
		parseTaskBoardView(param) ??
		parseTaskBoardView(cookie) ??
		DEFAULT_TASK_BOARD_VIEW
	);
}
