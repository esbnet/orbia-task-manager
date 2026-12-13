import { Orbit } from "@/components/animate-ui/icons/orbit";
import { cn } from "@/lib/utils";
import { AnimateIcon } from "@animate-ui/react/icons";
import Link from "next/link";

/**
 * Logo do Orbia. A órbita gira ao passar o mouse.
 * `compact` esconde o nome em telas pequenas (usado no header).
 */
export default function Logo({ compact = false }: { compact?: boolean }) {
	return (
		<AnimateIcon animateOnHover asChild>
			<Link
				href="/"
				title="Orbia – Rotina, foco e progresso em um só lugar"
				className="inline-flex items-center gap-2 bg-foreground px-3 py-1.5 rounded-full w-fit font-bold text-background transition-transform active:scale-95"
			>
				<Orbit size={22} />
				<span className={cn(compact && "sr-only sm:not-sr-only")}>
					Orbia
				</span>
			</Link>
		</AnimateIcon>
	);
}
