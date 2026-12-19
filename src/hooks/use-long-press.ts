"use client";

import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";

/** Tempo segurando até abrir o menu (padrão de toque longo dos celulares). */
export const LONG_PRESS_MS = 600;
/** Deslocamento que transforma o toque em rolagem e cancela o toque longo. */
const MOVE_TOLERANCE_PX = 10;

interface UseLongPressOptions {
	onPress?: () => void;
	onLongPress: () => void;
	delay?: number;
	disabled?: boolean;
}

/**
 * Toque curto chama `onPress`; segurar por `delay` ms chama `onLongPress`.
 * O toque curto sai do evento `click`, então Enter e Espaço também funcionam.
 * Clique direito, a tecla de menu e Shift+F10 equivalem ao toque longo.
 * `pressed` serve para o efeito visual de tecla afundada; `holding`, para o
 * anel que se preenche enquanto o dedo está no botão.
 */
export function useLongPress({
	onPress,
	onLongPress,
	delay = LONG_PRESS_MS,
	disabled = false,
}: UseLongPressOptions) {
	const [pressed, setPressed] = useState(false);
	const [holding, setHolding] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const start = useRef<{ x: number; y: number } | null>(null);
	// O clique que vem depois de um toque longo (ou de um arrasto) não é um toque.
	const suppressClick = useRef(false);

	const clearTimer = useCallback(() => {
		if (timer.current) clearTimeout(timer.current);
		timer.current = null;
	}, []);

	const release = useCallback(() => {
		clearTimer();
		start.current = null;
		setPressed(false);
		setHolding(false);
	}, [clearTimer]);

	useEffect(() => clearTimer, [clearTimer]);

	const fireLongPress = useCallback(() => {
		suppressClick.current = true;
		release();
		onLongPress();
	}, [onLongPress, release]);

	const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
		if (disabled || event.button !== 0) return;
		suppressClick.current = false;
		start.current = { x: event.clientX, y: event.clientY };
		setPressed(true);
		setHolding(true);
		clearTimer();
		timer.current = setTimeout(fireLongPress, delay);
	};

	const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
		if (!start.current) return;
		const dx = event.clientX - start.current.x;
		const dy = event.clientY - start.current.y;
		if (Math.hypot(dx, dy) > MOVE_TOLERANCE_PX) {
			suppressClick.current = true;
			release();
		}
	};

	const onClick = (event: React.MouseEvent<HTMLElement>) => {
		if (suppressClick.current) {
			suppressClick.current = false;
			event.preventDefault();
			return;
		}
		if (!disabled) onPress?.();
	};

	const onContextMenu = (event: React.MouseEvent<HTMLElement>) => {
		// Clique direito no computador; no Android o toque longo também dispara este evento.
		event.preventDefault();
		if (disabled) return;
		fireLongPress();
	};

	const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
		if (disabled) return;
		if (
			event.key === "ContextMenu" ||
			(event.key === "F10" && event.shiftKey)
		) {
			event.preventDefault();
			fireLongPress();
			return;
		}
		if (event.key === "Enter" || event.key === " ") setPressed(true);
	};

	const onKeyUp = (event: React.KeyboardEvent<HTMLElement>) => {
		if (event.key === "Enter" || event.key === " ") setPressed(false);
	};

	return {
		pressed,
		holding,
		handlers: {
			onPointerDown,
			onPointerMove,
			onPointerUp: release,
			onPointerLeave: release,
			onPointerCancel: release,
			onClick,
			onContextMenu,
			onKeyDown,
			onKeyUp,
			onBlur: release,
		},
	};
}
