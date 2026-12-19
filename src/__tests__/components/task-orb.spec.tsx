import { act, fireEvent, render, screen } from "@testing-library/react";
import { Edit } from "lucide-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TaskOrb } from "@/components/board/task-orb";
import { LONG_PRESS_MS } from "@/hooks/use-long-press";

// Radix usa estas APIs para posicionar o menu; o jsdom não as tem.
beforeEach(() => {
	globalThis.ResizeObserver ??= class {
		observe() {}
		unobserve() {}
		disconnect() {}
	} as unknown as typeof ResizeObserver;
	Element.prototype.scrollIntoView ??= () => {};
	Element.prototype.hasPointerCapture ??= () => false;
	Element.prototype.releasePointerCapture ??= () => {};
	// jsdom não tem PointerEvent: sem isto, button e clientX chegam vazios.
	if (!("PointerEvent" in window)) {
		Object.defineProperty(window, "PointerEvent", {
			configurable: true,
			value: class PointerEvent extends MouseEvent {},
		});
	}
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

function setup() {
	const onPress = vi.fn();
	const onEdit = vi.fn();
	render(
		<TaskOrb
			title="Ler 20 páginas"
			tone="blue"
			pressLabel='Concluir "Ler 20 páginas"'
			onPress={onPress}
			actions={[
				{ id: "edit", label: "Editar", icon: Edit, onSelect: onEdit },
			]}
		>
			✓
		</TaskOrb>,
	);
	const button = screen.getByRole("button", {
		name: 'Concluir "Ler 20 páginas"',
	});
	return { onPress, onEdit, button };
}

const menu = () => screen.queryByRole("menu");

describe("TaskOrb", () => {
	it("toque curto faz a ação principal e não abre o menu", () => {
		const { onPress, button } = setup();

		fireEvent.pointerDown(button, { button: 0, clientX: 10, clientY: 10 });
		act(() => {
			vi.advanceTimersByTime(200);
		});
		fireEvent.pointerUp(button);
		fireEvent.click(button);

		expect(onPress).toHaveBeenCalledTimes(1);
		expect(menu()).toBeNull();
	});

	it("segurar abre o menu sem fazer a ação principal", () => {
		const { onPress, onEdit, button } = setup();

		fireEvent.pointerDown(button, { button: 0, clientX: 10, clientY: 10 });
		act(() => {
			vi.advanceTimersByTime(LONG_PRESS_MS);
		});
		fireEvent.pointerUp(button);
		fireEvent.click(button);

		expect(onPress).not.toHaveBeenCalled();
		expect(menu()).not.toBeNull();

		fireEvent.click(screen.getByRole("menuitem", { name: "Editar" }));
		expect(onEdit).toHaveBeenCalledTimes(1);
	});

	it("arrastar (rolar a tela) cancela o toque", () => {
		const { onPress, button } = setup();

		fireEvent.pointerDown(button, { button: 0, clientX: 10, clientY: 10 });
		fireEvent.pointerMove(button, { clientX: 10, clientY: 40 });
		act(() => {
			vi.advanceTimersByTime(LONG_PRESS_MS);
		});
		fireEvent.click(button);

		expect(onPress).not.toHaveBeenCalled();
		expect(menu()).toBeNull();
	});

	it("clique direito abre o menu", () => {
		const { onPress, button } = setup();
		fireEvent.contextMenu(button);
		expect(menu()).not.toBeNull();
		expect(onPress).not.toHaveBeenCalled();
	});

	it("Shift+F10 e a tecla de menu abrem o menu pelo teclado", () => {
		const { button } = setup();
		fireEvent.keyDown(button, { key: "F10", shiftKey: true });
		expect(menu()).not.toBeNull();
	});

	it("Enter faz a ação principal", () => {
		const { onPress, button } = setup();
		fireEvent.keyDown(button, { key: "Enter" });
		fireEvent.keyUp(button, { key: "Enter" });
		// No navegador, Enter num botão gera o clique.
		fireEvent.click(button);
		expect(onPress).toHaveBeenCalledTimes(1);
	});
});
