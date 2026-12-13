"use client";

import { Heart } from "@/components/animate-ui/icons/heart";
import { RollingNumber } from "@/components/motion/rolling-number";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

const WORD_KEYS = ["home.word1", "home.word2", "home.word3"] as const;
const WORD_INTERVAL_MS = 2400;

/** Palavra final da frase que troca sozinha, rolando de baixo para cima. */
function WordRelay() {
	const { t } = useTranslation();
	const [index, setIndex] = useState(0);

	useEffect(() => {
		const id = setInterval(
			() => setIndex((i) => (i + 1) % WORD_KEYS.length),
			WORD_INTERVAL_MS,
		);
		return () => clearInterval(id);
	}, []);

	return (
		<span className="inline-flex relative overflow-hidden align-bottom">
			<AnimatePresence mode="popLayout" initial={false}>
				<motion.span
					key={WORD_KEYS[index]}
					initial={{ y: "100%", opacity: 0, filter: "blur(4px)" }}
					animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
					exit={{ y: "-100%", opacity: 0, filter: "blur(4px)" }}
					transition={{ type: "spring", stiffness: 300, damping: 30 }}
					className="font-semibold text-primary italic"
				>
					{t(WORD_KEYS[index])}
				</motion.span>
			</AnimatePresence>
		</span>
	);
}

/**
 * Topo da home: título que entra palavra por palavra, frase com palavra
 * rotativa e o indicador de atividades do dia com contagem rolante.
 */
export function HomeHero({
	totalCount,
	isLoading,
}: {
	totalCount: number;
	isLoading: boolean;
}) {
	const { t } = useTranslation();
	const words = t("home.title").split(" ");
	const hasActivities = totalCount > 0;

	return (
		<div className="flex justify-between items-end gap-4">
			<div className="flex flex-col gap-2">
				<h1 className="font-bold text-4xl md:text-6xl tracking-tight">
					{words.map((word, i) => (
						<motion.span
							// biome-ignore lint/suspicious/noArrayIndexKey: as palavras do título são fixas; a posição desambigua palavras repetidas.
							key={`${word}-${i}`}
							className="inline-block mr-[0.25em]"
							initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
							animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
							transition={{
								delay: 0.08 * i,
								type: "spring",
								stiffness: 200,
								damping: 22,
							}}
						>
							{word}
						</motion.span>
					))}
				</h1>
				<motion.p
					className="text-muted-foreground text-base md:text-lg"
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					transition={{ delay: 0.35, duration: 0.5 }}
				>
					{t("home.tagline")} <WordRelay />
				</motion.p>
			</div>

			<AnimatePresence>
				{!isLoading && (
					<motion.div
						initial={{ opacity: 0, scale: 0.8 }}
						animate={{ opacity: 1, scale: 1 }}
						transition={{
							type: "spring",
							stiffness: 260,
							damping: 20,
						}}
						className={cn(
							"flex items-center gap-2 px-3 py-2 border rounded-full font-medium text-sm shrink-0",
							hasActivities
								? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900"
								: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900",
						)}
					>
						{/* Com atividades, o coração bate em loop; no dia livre fica parado. */}
						<Heart
							size={18}
							animate={hasActivities}
							loop={hasActivities}
							loopDelay={900}
							className={
								hasActivities ? "fill-rose-500/20" : undefined
							}
							aria-hidden="true"
						/>
						{hasActivities ? (
							<span className="flex items-baseline gap-1">
								<RollingNumber value={totalCount} />
								{t("home.today")}
							</span>
						) : (
							t("home.freeDay")
						)}
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}
