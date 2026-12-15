/**
 * Sons das ações da interface (abrir diálogo, salvar, atualizar, excluir, cancelar...).
 * Motor baseado no `sound-engine` do soundcn: Web Audio API, sem dependências,
 * com os áudios decodificados uma vez e guardados em cache.
 *
 * Navegadores só liberam áudio depois de um gesto do usuário (clique, toque, tecla).
 * Sons disparados antes disso são descartados, exceto o de abertura do app,
 * que espera o primeiro gesto.
 */
import { SOUND_ASSETS, type SoundKind } from "./assets";

export type { SoundKind } from "./assets";

/** Volume de cada som, de 0 a 1: os de fundo mais baixos que os de confirmação. */
const VOLUMES: Record<SoundKind, number> = {
	startup: 0.35,
	open: 0.3,
	create: 0.5,
	update: 0.4,
	delete: 0.5,
	cancel: 0.35,
	complete: 0.5,
	archive: 0.4,
};

let audioContext: AudioContext | null = null;
const bufferCache = new Map<SoundKind, Promise<AudioBuffer>>();

function getAudioContext(): AudioContext | null {
	if (typeof window === "undefined") return null;
	if (!audioContext) {
		const AudioContextClass =
			window.AudioContext ??
			(window as unknown as { webkitAudioContext?: typeof AudioContext })
				.webkitAudioContext;
		if (!AudioContextClass) return null;
		audioContext = new AudioContextClass();
	}
	return audioContext;
}

function decode(context: AudioContext, kind: SoundKind): Promise<AudioBuffer> {
	const cached = bufferCache.get(kind);
	if (cached) return cached;

	const base64 = SOUND_ASSETS[kind].dataUri.split(",")[1];
	const binary = atob(base64);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

	const decoding = context.decodeAudioData(bytes.buffer);
	// Se falhar, permite tentar de novo na próxima vez.
	decoding.catch(() => bufferCache.delete(kind));
	bufferCache.set(kind, decoding);
	return decoding;
}

/** Toca um som da interface. Nunca lança erro: som é enfeite, não pode quebrar a ação. */
export async function playAppSound(kind: SoundKind): Promise<void> {
	try {
		const context = getAudioContext();
		if (!context) return;
		if (context.state === "suspended") {
			// Sem gesto do usuário o resume não conclui; não acumula sons para depois.
			// Navegadores sem `userActivation` tentam mesmo assim.
			const activation = navigator.userActivation;
			if (activation && !activation.hasBeenActive) return;
			await context.resume();
		}

		const buffer = await decode(context, kind);
		const source = context.createBufferSource();
		const gain = context.createGain();
		source.buffer = buffer;
		gain.gain.value = VOLUMES[kind];
		source.connect(gain);
		gain.connect(context.destination);
		source.start(0);
	} catch {
		// Áudio indisponível (navegador sem suporte, modo silencioso etc.).
	}
}

const STARTUP_KEY = "orbia:startup-sound-played";

/**
 * Toca o som de abertura uma vez por sessão do navegador (ou por abertura do app instalado).
 * Se o áudio ainda não foi liberado, toca no primeiro toque, clique ou tecla.
 */
export function playStartupSoundOnce(): () => void {
	if (typeof window === "undefined") return () => {};

	// A marcação só é gravada quando o som toca: no Strict Mode o efeito roda,
	// é desfeito e roda de novo, e o segundo precisa continuar esperando.
	const play = () => {
		try {
			if (sessionStorage.getItem(STARTUP_KEY)) return;
			sessionStorage.setItem(STARTUP_KEY, "1");
		} catch {
			// sessionStorage bloqueado: toca sem a marcação.
		}
		void playAppSound("startup");
	};

	try {
		if (sessionStorage.getItem(STARTUP_KEY)) return () => {};
	} catch {
		// Segue sem a marcação.
	}

	if (navigator.userActivation?.hasBeenActive) {
		play();
		return () => {};
	}

	const events = ["pointerdown", "keydown"] as const;
	const onFirstGesture = () => {
		cleanup();
		play();
	};
	function cleanup() {
		for (const event of events) {
			window.removeEventListener(event, onFirstGesture, true);
		}
	}
	for (const event of events) {
		window.addEventListener(event, onFirstGesture, true);
	}
	return cleanup;
}
