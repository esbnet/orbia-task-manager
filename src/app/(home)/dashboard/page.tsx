import { redirect } from "next/navigation";

/** O Dashboard foi unificado em Analytics; o endereço antigo continua funcionando. */
export default function DashboardPage() {
	redirect("/analytics");
}
