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
			<div className="top-1/2 left-1/2 absolute size-[24rem] -translate-x-1/2 -translate-y-1/2">
				<div className="border border-foreground/[0.08] border-dashed rounded-full size-full motion-safe:animate-[spin_40s_linear_infinite_reverse]">
					<span className="-top-1 left-1/2 absolute bg-foreground/40 rounded-full size-1.5" />
				</div>
			</div>
		</div>
	);
}
