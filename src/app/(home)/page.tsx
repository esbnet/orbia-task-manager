import { auth } from "@/auth";
import SignInForm from "@/components/auth/signin-form";
import { OverviewPage } from "@/components/overview/overview-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "Início",
	description: "Resumo do seu dia: progresso, foco, prazos e metas",
};

export const dynamic = "force-dynamic";

export default async function Home() {
	const session = await auth();

	if (!session?.user?.id) {
		return <SignInForm />;
	}

	const firstName = session.user.name?.trim().split(/\s+/)[0];

	return <OverviewPage firstName={firstName} />;
}
