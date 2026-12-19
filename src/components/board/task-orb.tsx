"use client";

import { LoaderCircle, type LucideIcon } from "lucide-react";
import {
	type CSSProperties,
	Fragment,
	type ReactNode,
	useId,
	useRef,
	useState,
} from "react";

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

/** Cores de cada tom, em variáveis do Tailwind 4, para a face, a borda e o brilho. */
const TONES: Record<
	TaskOrbTone,
	{ hi: string; face: string; edge: string; glow: string; ring: string }
> = {
	blue: {
		hi: "var(--color-sky-300)",
		face: "var(--color-blue-500)",
		edge: "var(--color-blue-800)",
		glow: "var(--color-blue-500)",
		ring: "var(--color-blue-500)",
	},
	emerald: {
		hi: "var(--color-emerald-300)",
		face: "var(--color-emerald-500)",
		edge: "var(--color-emerald-800)",
		glow: "var(--color-emerald-500)",
		ring: "var(--color-emerald-500)",
	},
	amber: {
		hi: "var(--color-amber-200)",
		face: "var(--color-amber-500)",
		edge: "var(--color-amber-800)",
		glow: "var(--color-amber-500)",
		ring: "var(--color-amber-500)",
	},
	violet: {
		hi: "var(--color-fuchsia-300)",
		face: "var(--color-violet-500)",
		edge: "var(--color-violet-800)",
		glow: "var(--color-violet-500)",
		ring: "var(--color-violet-500)",
	},
	red: {
		hi: "var(--color-rose-300)",
		face: "var(--color-red-500)",
		edge: "var(--color-red-800)",
		glow: "var(--color-red-500)",
		ring: "var(--color-red-500)",
	},
	slate: {
		hi: "var(--color-slate-300)",
		face: "var(--color-slate-500)",
		edge: "var(--color-slate-700)",
		glow: "var(--color-slate-500)",
		ring: "var(--color-slate-500)",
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
 * Ao pressionar, a tecla afunda sobre a própria borda e sobe ao soltar.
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
	const style = {
		"--orb-hi": colors.hi,
		"--orb-face": colors.face,
		"--orb-edge": colors.edge,
		"--orb-glow": colors.glow,
	} as CSSProperties;

	return (
		<div
			className="flex flex-col items-center gap-2 w-full min-w-0"
			style={style}
		>
			<div className="relative size-16 sm:size-[72px] shrink-0">
				{/* Anéis: progresso (fixo) e "segurando" (preenche até abrir o menu). */}
				<svg
					aria-hidden="true"
					viewBox="0 0 100 100"
					className="-inset-1.5 absolute -rotate-90 pointer-events-none"
				>
					{hasProgress && (
						<>
							<circle
								cx="50"
								cy="50"
								r={RING_RADIUS}
								fill="none"
								strokeWidth="3"
								className="stroke-muted"
							/>
							<circle
								cx="50"
								cy="50"
								r={RING_RADIUS}
								fill="none"
								strokeWidth="3"
								strokeLinecap="round"
								stroke={colors.ring}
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
							"absolute inset-0 flex justify-center items-center rounded-full outline-none text-white cursor-pointer select-none",
							"[-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] touch-manipulation",
							// Face com brilho no alto e a borda inferior que dá a altura da tecla.
							"bg-[radial-gradient(circle_at_32%_24%,var(--orb-hi),var(--orb-face)_62%)]",
							"shadow-[0_6px_0_0_var(--orb-edge),0_14px_22px_-10px_var(--orb-glow),inset_0_2px_0_rgb(255_255_255/0.35),inset_0_-3px_6px_rgb(0_0_0/0.18)]",
							"transition-[translate,box-shadow,filter] duration-100 ease-out",
							"hover:brightness-105",
							// Já feito hoje: a tecla fica meio afundada, como uma tecla travada.
							"data-[done=true]:data-[pressed=false]:translate-y-[3px] data-[done=true]:saturate-[0.85] data-[done=true]:data-[pressed=false]:shadow-[0_3px_0_0_var(--orb-edge),0_8px_14px_-10px_var(--orb-glow),inset_0_2px_0_rgb(255_255_255/0.3),inset_0_-3px_6px_rgb(0_0_0/0.18)]",
							// Pressionada: afunda sobre a borda.
							"data-[pressed=true]:translate-y-[5px] data-[pressed=true]:shadow-[0_1px_0_0_var(--orb-edge),0_4px_8px_-6px_var(--orb-glow),inset_0_3px_8px_rgb(0_0_0/0.28)]",
							"focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
							busy && "cursor-wait",
						)}
					>
						<span className="drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)] [&_svg]:size-6 sm:[&_svg]:size-7 font-bold text-sm tabular-nums">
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
								className="-top-1 -right-1 absolute flex justify-center items-center bg-background shadow-sm px-1 border rounded-full min-w-5 h-5 font-semibold text-[10px] text-foreground tabular-nums [&_svg]:size-3"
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
