import { cn } from "@/lib/utils";

/**
 * Fundo decorativo com brilho e órbitas animadas, o mesmo da tela de entrada.
 * Fica atrás do conteúdo: o pai precisa de `relative` e `isolate`.
 * A rotação respeita `prefers-reduced-motion`.
 */
export function OrbitBackground({ className }: { className?: string }) {
	return (
		<div
			aria-hidden
			className={cn(
				"-z-10 absolute inset-0 pointer-events-none",
				className,
			)}
		>
			<div className="top-1/2 left-1/2 absolute bg-primary/20 blur-3xl rounded-full size-[28rem] -translate-x-1/2 -translate-y-1/2" />
			<div className="top-1/2 left-1/2 absolute border border-foreground/[0.06] rounded-full size-[36rem] -translate-x-1/2 -translate-y-1/2" />
			<div className="top-1/2 left-1/2 absolute size-[52rem] -translate-x-1/2 -translate-y-1/2">
				<div className="border border-foreground/[0.05] rounded-full size-full motion-safe:animate-[spin_60s_linear_infinite]">
					<span className="top-1/2 -left-1 absolute bg-primary shadow-[0_0_16px_4px] shadow-primary/50 rounded-full size-2" />
				</div>
			</div>
			{/* Órbita média, lenta e no sentido contrário, com um ponto azul. */}
			<div className="top-1/2 left-1/2 absolute size-[44rem] -translate-x-1/2 -translate-y-1/2">
				<div className="border border-foreground/[0.04] rounded-full size-full motion-safe:animate-[spin_90s_linear_infinite_reverse]">
					<span className="-bottom-[3px] left-1/2 absolute bg-sky-400 shadow-[0_0_12px_3px] shadow-sky-400/40 rounded-full size-1.5" />
				</div>
			</div>
			<div className="top-1/2 left-1/2 absolute size-[24rem] -translate-x-1/2 -translate-y-1/2">
				<div className="border border-foreground/[0.08] border-dashed rounded-full size-full motion-safe:animate-[spin_40s_linear_infinite_reverse]">
					<span className="-top-1 left-1/2 absolute bg-foreground/40 rounded-full size-1.5" />
				</div>
			</div>
			{/* Órbita interna, pontilhada e rápida, com um ponto âmbar. */}
			<div className="top-1/2 left-1/2 absolute size-[15rem] -translate-x-1/2 -translate-y-1/2">
				<div className="border border-foreground/[0.07] border-dotted rounded-full size-full motion-safe:animate-[spin_22s_linear_infinite]">
					<span className="top-1/2 -right-[3px] absolute bg-amber-400 shadow-[0_0_10px_2px] shadow-amber-400/40 rounded-full size-1.5" />
				</div>
			</div>
		</div>
	);
}
