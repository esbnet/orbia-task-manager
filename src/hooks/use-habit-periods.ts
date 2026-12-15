import { getDateInSaoPaulo, getStartOfTodayInSaoPaulo } from "@/lib/date-utils";
import { useQuery } from "@tanstack/react-query";
import { useAuthenticatedApi } from "./use-authenticated-api";

/** O gráfico de evolução semanal só precisa dos registros dos últimos 7 dias. */
const RECENT_DAYS = 7;

function recentSince(): string {
    const start = getStartOfTodayInSaoPaulo().getTime() - RECENT_DAYS * 24 * 60 * 60 * 1000;
    return getDateInSaoPaulo(new Date(start));
}

interface HabitPeriod {
    id: string;
    habitId: string;
    periodType: string;
    startDate: Date;
    endDate?: Date;
    count: number;
    target?: number;
    isActive: boolean;
    habit: {
        title: string;
        difficulty: string;
        tags: string[];
        direction: string;
    };
    HabitEntry: {
        timestamp: Date;
    }[];
}

async function fetchHabitPeriods(since: string): Promise<HabitPeriod[]> {
    const response = await fetch(`/api/habit-periods?since=${since}`);
    if (!response.ok) {
        throw new Error(`Erro ao buscar habit periods: ${response.status}`);
    }
    const data = await response.json();
    return data.habitPeriods || [];
}

export function useHabitPeriods() {
    const { isAuthenticated } = useAuthenticatedApi();

    const since = recentSince();

    return useQuery({
        queryKey: ["habitPeriods", since],
        queryFn: () => fetchHabitPeriods(since),
        enabled: isAuthenticated,
    });
}
