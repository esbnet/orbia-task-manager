import { auth } from "@/auth";
import SignInForm from "@/components/auth/signin-form";
import HomeOpenclawAlternative from "@/components/home/home-openclaw-alternative";
import HomePage from "@/components/home/home-page";
import {
	TASK_BOARD_VIEW_COOKIE,
	TASK_BOARD_VIEW_PARAM,
	resolveTaskBoardView,
} from "@/lib/task-board-view";
import { UserConfigModule } from "@/modules/user-config";
import type { Metadata } from "next";
import { cookies } from "next/headers";

export const metadata: Metadata = {
	title: "Tarefas",
	description: "Quadro de hábitos, tarefas e metas"
};

export const dynamic = 'force-dynamic';

type HomeProps = {
	searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function normalizeParam(value: string | string[] | undefined): string {
	if (Array.isArray(value)) {
		return value[0]?.toLowerCase() ?? "";
	}

	return value?.toLowerCase() ?? "";
}

export default async function TasksPage({ searchParams }: HomeProps) {
	const session = await auth();
	const userId = session?.user?.id;

	if (!session || !userId) {
		return <SignInForm />;
	}

	const params = (await searchParams) ?? {};
	const layoutParam = normalizeParam(params.layout);
	const variantParam = normalizeParam(params.variant);
	const layoutFromEnv = process.env.HOME_LAYOUT_VARIANT?.toLowerCase() ?? "";
	const persistedLayout = (await UserConfigModule.get(userId))?.homeLayout;
	const wantsAlternative =
		layoutParam === "openclaw" ||
		layoutParam === "alt" ||
		variantParam === "openclaw" ||
		layoutFromEnv === "openclaw" ||
		persistedLayout === "openclaw";

	if (wantsAlternative) return <HomeOpenclawAlternative />;

	// Categoria do quadro: endereço, depois a última usada (cookie), depois Tarefas.
	const view = resolveTaskBoardView(
		normalizeParam(params[TASK_BOARD_VIEW_PARAM]),
		(await cookies()).get(TASK_BOARD_VIEW_COOKIE)?.value,
	);

	return <HomePage initialView={view} />;
}
