"use client";

import { LoaderCircle, type LucideIcon } from "lucide-react";
import { Fragment, type ReactNode, useId, useRef, useState } from "react";

import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LONG_PRESS_MS, useLongPress } from "@/hooks/use-long-press";
import { cn } from "@/lib/utils";

export type TaskOrbTone =
	| "blue"
	| "emerald"
	| "amber"
	| "violet"
	| "red"
	| "slate";

export interface TaskOrbAction {
	id: string;
	label: string;
	icon: LucideIcon;
	onSelect: () => void;
	destructive?: boolean;
	disabled?: boolean;
	/** Começa um novo grupo no menu, separado por uma linha. */
	separated?: boolean;
}

interface TaskOrbProps {
	title: string;
	/** Conteúdo no centro do botão: ícone da ação ou um número curto. */
	children: ReactNode;
	tone: TaskOrbTone;
	/** Rótulo acessível do toque curto (ex.: Concluir "Ler 20 páginas"). */
	pressLabel: string;
	/** Toque curto. Sem ele, o toque curto abre o menu. */
	onPress?: () => void;
	actions: TaskOrbAction[];
	/** Linha curta abaixo do título: horário, prazo, sequência. */
	caption?: string;
	captionTone?: "muted" | "warning" | "danger";
	/** Selo no canto do botão: contagem do dia, foco, etapa pronta. */
	badge?: ReactNode;
	badgeLabel?: string;
	/** 0–100: anel de progresso em volta do botão. */
	progress?: number | null;
	/** Já feito hoje: a tecla fica levemente afundada. */
	done?: boolean;
	busy?: boolean;
}

/**
 * Cores de cada tom, como variáveis CSS em classes (o Tailwind só gera as cores
 * que aparecem nelas). `face` e `glow` alimentam o vidro; `ink` e `ring` trocam
 * de tom com o tema para manter contraste no claro e no escuro.
 */
const TONES: Record<TaskOrbTone, { vars: string }> = {
	blue: {
		vars: "[--orb-face:var(--color-blue-500)] [--orb-glow:var(--color-sky-400)] [--orb-ink:var(--color-blue-600)] dark:[--orb-ink:var(--color-blue-300)] [--orb-ring:var(--color-blue-600)] dark:[--orb-ring:var(--color-blue-400)]",
	},
	emerald: {
		vars: "[--orb-face:var(--color-emerald-500)] [--orb-glow:var(--color-teal-400)] [--orb-ink:var(--color-emerald-600)] dark:[--orb-ink:var(--color-emerald-300)] [--orb-ring:var(--color-emerald-600)] dark:[--orb-ring:var(--color-emerald-400)]",
	},
	amber: {
		vars: "[--orb-face:var(--color-amber-500)] [--orb-glow:var(--color-yellow-400)] [--orb-ink:var(--color-amber-700)] dark:[--orb-ink:var(--color-amber-300)] [--orb-ring:var(--color-amber-700)] dark:[--orb-ring:var(--color-amber-400)]",
	},
	violet: {
		vars: "[--orb-face:var(--color-violet-500)] [--orb-glow:var(--color-fuchsia-400)] [--orb-ink:var(--color-violet-600)] dark:[--orb-ink:var(--color-violet-300)] [--orb-ring:var(--color-violet-600)] dark:[--orb-ring:var(--color-violet-400)]",
	},
	red: {
		vars: "[--orb-face:var(--color-red-500)] [--orb-glow:var(--color-rose-400)] [--orb-ink:var(--color-red-600)] dark:[--orb-ink:var(--color-red-300)] [--orb-ring:var(--color-red-600)] dark:[--orb-ring:var(--color-red-400)]",
	},
	slate: {
		vars: "[--orb-face:var(--color-slate-500)] [--orb-glow:var(--color-slate-400)] [--orb-ink:var(--color-slate-700)] dark:[--orb-ink:var(--color-slate-300)] [--orb-ring:var(--color-slate-700)] dark:[--orb-ring:var(--color-slate-400)]",
	},
};

const captionClass = {
	muted: "text-muted-foreground",
	warning: "text-amber-600 dark:text-amber-400",
	danger: "text-red-600 dark:text-red-400",
};

// Anel em volta do botão (viewBox 0 0 100 100).
const RING_RADIUS = 47;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
// O anel de "segurar" só começa depois de um instante, para o toque curto não piscar.
const HOLD_RING_DELAY_MS = 150;

/**
 * Item do quadro como uma tecla redonda: o toque curto faz a ação principal e
 * segurar (ou clique direito, tecla de menu, Shift+F10) abre os comandos.
 * Face de vidro tingido; ao pressionar, a tecla encolhe e volta ao soltar,
 * sem sair do centro do anel de progresso.
 */
export function TaskOrb({
	title,
	children,
	tone,
	pressLabel,
	onPress,
	actions,
	caption,
	captionTone = "muted",
	badge,
	badgeLabel,
	progress,
	done = false,
	busy = false,
}: TaskOrbProps) {
	const [menuOpen, setMenuOpen] = useState(false);
	const buttonRef = useRef<HTMLButtonElement>(null);
	const hintId = useId();
	const colors = TONES[tone];

	const { pressed, holding, handlers } = useLongPress({
		onPress: onPress ?? (() => setMenuOpen(true)),
		onLongPress: () => {
			navigator.vibrate?.(12);
			setMenuOpen(true);
		},
		disabled: busy,
	});

	const sunk = pressed || menuOpen;
	const hasProgress = typeof progress === "number";

	return (
		<div
			className={cn(
				"flex flex-col items-center gap-2 w-full min-w-0",
				colors.vars,
			)}
		>
			<div className="relative size-16 sm:size-[72px] shrink-0">
				{/* Anéis: progresso (fixo) e "segurando" (preenche até abrir o menu). */}
				{/* Tamanho explícito: um SVG absoluto não estica só com inset. */}
				<svg
					aria-hidden="true"
					viewBox="0 0 100 100"
					className="top-1/2 left-1/2 absolute size-[calc(100%+12px)] -translate-x-1/2 -translate-y-1/2 -rotate-90 pointer-events-none"
				>
					{hasProgress && (
						<>
							<circle
								cx="50"
								cy="50"
								r={RING_RADIUS}
								fill="none"
								strokeWidth="4"
								className="stroke-foreground/15 dark:stroke-foreground/20"
							/>
							<circle
								cx="50"
								cy="50"
								r={RING_RADIUS}
								fill="none"
								strokeWidth="4"
								strokeLinecap="round"
								stroke="var(--orb-ring)"
								strokeDasharray={RING_LENGTH}
								strokeDashoffset={
									RING_LENGTH *
									(1 -
										Math.min(100, Math.max(0, progress)) /
											100)
								}
								className="transition-[stroke-dashoffset] duration-700 ease-out"
							/>
						</>
					)}
					<circle
						cx="50"
						cy="50"
						r={RING_RADIUS}
						fill="none"
						strokeWidth="4"
						strokeLinecap="round"
						className="stroke-foreground/80"
						strokeDasharray={RING_LENGTH}
						strokeDashoffset={holding ? 0 : RING_LENGTH}
						style={{
							opacity: holding ? 1 : 0,
							transition: holding
								? `stroke-dashoffset ${LONG_PRESS_MS - HOLD_RING_DELAY_MS}ms linear ${HOLD_RING_DELAY_MS}ms, opacity 120ms ease ${HOLD_RING_DELAY_MS}ms`
								: "opacity 120ms ease",
						}}
					/>
				</svg>

				<DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
					{/* Âncora do menu; quem recebe toque e foco é o botão abaixo. */}
					<DropdownMenuTrigger asChild>
						<span
							aria-hidden="true"
							tabIndex={-1}
							className="absolute inset-0 pointer-events-none"
						/>
					</DropdownMenuTrigger>

					<button
						ref={buttonRef}
						type="button"
						aria-label={pressLabel}
						aria-describedby={hintId}
						aria-haspopup="menu"
						data-slot="task-orb"
						aria-expanded={menuOpen}
						aria-busy={busy}
						data-pressed={sunk}
						data-done={done}
						{...handlers}
						className={cn(
							"absolute inset-0 flex justify-center items-center rounded-full outline-none cursor-pointer select-none",
							"[-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] touch-manipulation",
							// Vidro tingido: face translúcida, borda fina e brilho suave do tom.
							"text-[var(--orb-ink)] backdrop-blur-md",
							"bg-[linear-gradient(150deg,color-mix(in_oklab,var(--orb-face)_30%,transparent),color-mix(in_oklab,var(--orb-face)_10%,transparent))]",
							"border border-[color-mix(in_oklab,var(--orb-face)_45%,transparent)]",
							"shadow-[0_10px_24px_-12px_color-mix(in_oklab,var(--orb-glow)_70%,transparent),inset_0_1px_0_rgb(255_255_255/0.35),inset_0_-8px_16px_-10px_color-mix(in_oklab,var(--orb-face)_50%,transparent)]",
							// Reflexo no alto da face.
							"before:absolute before:inset-x-2 before:top-0.5 before:h-1/2 before:rounded-t-full before:bg-gradient-to-b before:from-white/30 before:to-transparent before:pointer-events-none",
							// Escala em vez de deslocar: a tecla continua centrada no anel.
							"transition-[scale,background,box-shadow,color] duration-150 ease-out",
							"hover:scale-[1.04] hover:bg-[linear-gradient(150deg,color-mix(in_oklab,var(--orb-face)_40%,transparent),color-mix(in_oklab,var(--orb-face)_16%,transparent))]",
							// Já feito hoje: vidro preenchido pelo tom, ícone branco.
							"data-[done=true]:text-white data-[done=true]:bg-[linear-gradient(150deg,color-mix(in_oklab,var(--orb-face)_88%,transparent),color-mix(in_oklab,var(--orb-face)_68%,transparent))] data-[done=true]:border-white/25",
							// Pressionada: encolhe e a sombra recolhe.
							"data-[pressed=true]:scale-[0.93] data-[pressed=true]:shadow-[0_4px_10px_-8px_color-mix(in_oklab,var(--orb-glow)_70%,transparent),inset_0_2px_8px_rgb(0_0_0/0.18)]",
							"focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
							busy && "cursor-wait",
						)}
					>
						<span className="relative [&_svg]:size-6 sm:[&_svg]:size-7 font-bold text-sm tabular-nums">
							{busy ? (
								<LoaderCircle
									className="animate-spin"
									aria-hidden="true"
								/>
							) : (
								children
							)}
						</span>
						{badge !== undefined && badge !== null && (
							<span
								className="-top-1 -right-1 absolute flex justify-center items-center bg-background/80 backdrop-blur-sm shadow-sm px-1 border border-border/60 rounded-full min-w-5 h-5 font-semibold text-[10px] text-foreground tabular-nums [&_svg]:size-3"
								aria-label={badgeLabel}
							>
								{badge}
							</span>
						)}
					</button>

					<DropdownMenuContent
						align="center"
						sideOffset={14}
						className="min-w-48"
						onCloseAutoFocus={(event) => {
							event.preventDefault();
							buttonRef.current?.focus();
						}}
					>
						<DropdownMenuLabel className="max-w-60 truncate">
							{title}
						</DropdownMenuLabel>
						<DropdownMenuSeparator />
						{actions.map(
							({
								id,
								label,
								icon: Icon,
								onSelect,
								destructive,
								disabled,
								separated,
							}) => (
								<Fragment key={id}>
									{separated && <DropdownMenuSeparator />}
									<DropdownMenuItem
										disabled={disabled}
										onSelect={onSelect}
										className={cn(
											"gap-2.5",
											destructive &&
												"text-red-600 focus:text-red-700 dark:focus:text-red-300 dark:text-red-400",
										)}
									>
										<Icon
											className="size-4"
											aria-hidden="true"
										/>
										{label}
									</DropdownMenuItem>
								</Fragment>
							),
						)}
					</DropdownMenuContent>
				</DropdownMenu>
			</div>

			<div className="flex flex-col items-center gap-0.5 w-full min-w-0 text-center">
				<span className="w-full font-medium text-foreground text-xs sm:text-sm line-clamp-2 leading-tight break-words">
					{title}
				</span>
				{caption && (
					<span
						className={cn(
							"w-full text-[11px] truncate tabular-nums",
							captionClass[captionTone],
						)}
					>
						{caption}
					</span>
				)}
				<span id={hintId} className="sr-only">
					Segure para ver mais opções.
				</span>
			</div>
		</div>
	);
}
