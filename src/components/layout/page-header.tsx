"use client";

import { motion } from "motion/react";

/**
 * Cabeçalho padrão das telas: título que entra palavra por palavra e
 * descrição em seguida, no mesmo estilo da home.
 */
export function PageHeader({
	title,
	description,
	actions,
}: {
	title: string;
	description?: string;
	actions?: React.ReactNode;
}) {
	const words = title.split(" ");

	return (
		<div className="flex flex-wrap justify-between items-end gap-4">
			<div className="flex flex-col gap-1">
				<h1 className="font-bold text-3xl md:text-4xl tracking-tight">
					{words.map((word, i) => (
						<motion.span
							// biome-ignore lint/suspicious/noArrayIndexKey: as palavras do título são fixas; a posição desambigua palavras repetidas.
							key={`${word}-${i}`}
							className="inline-block mr-[0.25em]"
							initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
							animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
							transition={{
								delay: 0.06 * i,
								type: "spring",
								stiffness: 220,
								damping: 24,
							}}
						>
							{word}
						</motion.span>
					))}
				</h1>
				{description && (
					<motion.p
						className="text-muted-foreground"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						transition={{ delay: 0.25, duration: 0.4 }}
					>
						{description}
					</motion.p>
				)}
			</div>
			{actions}
		</div>
	);
}
