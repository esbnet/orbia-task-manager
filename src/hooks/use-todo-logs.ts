import { getDateInSaoPaulo, getStartOfTodayInSaoPaulo } from "@/lib/date-utils";
import { useQuery } from "@tanstack/react-query";
import { useAuthenticatedApi } from "./use-authenticated-api";

/** O gráfico de evolução semanal só precisa das conclusões dos últimos 7 dias. */
const RECENT_DAYS = 7;

function recentSince(): string {
    const start = getStartOfTodayInSaoPaulo().getTime() - RECENT_DAYS * 24 * 60 * 60 * 1000;
    return getDateInSaoPaulo(new Date(start));
}

interface TodoLog {
    id: string;
    todoId: string;
    todoTitle: string;
    completedAt: Date;
    difficulty: string;
    tags: string[];
    createdAt: Date;
}

async function fetchTodoLogs(since: string): Promise<TodoLog[]> {
    const response = await fetch(`/api/todo-logs?since=${since}`);
    if (!response.ok) {
        throw new Error(`Erro ao buscar todo logs: ${response.status}`);
    }
    const data = await response.json();
    return data.todoLogs || [];
}

export function useTodoLogs() {
    const { isAuthenticated } = useAuthenticatedApi();

    const since = recentSince();

    return useQuery({
        queryKey: ["todoLogs", since],
        queryFn: () => fetchTodoLogs(since),
        enabled: isAuthenticated,
    });
}
