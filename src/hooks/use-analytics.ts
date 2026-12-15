import type {
	AnalyticsRange,
	AnalyticsSnapshot,
} from "@/modules/analytics/types";
import { useQuery } from "@tanstack/react-query";
import { useAuthenticatedApi } from "./use-authenticated-api";

export const analyticsKeys = {
	all: ["analytics"] as const,
	range: (range: AnalyticsRange) => [...analyticsKeys.all, range] as const,
};

/**
 * Analytics do período, calculado no servidor a partir do histórico real
 * (GET /api/analytics). Recarrega ao montar a tela e ao voltar para a janela,
 * então reflete o que foi feito em outras telas.
 */
export function useAnalytics(range: AnalyticsRange = "week") {
	const { isAuthenticated } = useAuthenticatedApi();

	return useQuery({
		queryKey: analyticsKeys.range(range),
		queryFn: async (): Promise<AnalyticsSnapshot> => {
			const response = await fetch(`/api/analytics?range=${range}`);
			if (!response.ok) throw new Error("Erro ao carregar a análise");
			const data = await response.json();
			return data.analytics;
		},
		enabled: isAuthenticated,
		refetchOnWindowFocus: true,
	});
}
