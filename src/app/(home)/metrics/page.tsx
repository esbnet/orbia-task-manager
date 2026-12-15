import { redirect } from "next/navigation";

/** Métricas foi unificada em Analytics; o endereço antigo continua funcionando. */
export default function MetricsPage() {
	redirect("/analytics");
}
