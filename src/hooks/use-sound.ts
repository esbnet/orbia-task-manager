import { type SoundKind, playAppSound } from "@/lib/sounds";

/**
 * Sons das ações de tarefas, hábitos e metas (sons do soundcn, ver `src/lib/sounds`).
 * Mantém a API antiga (`playCreate`, `playUpdate`...) usada pelos hooks de mutação.
 * As funções são estáveis: não dependem de estado do componente.
 */
const sounds = {
	play: (type: SoundKind) => {
		void playAppSound(type);
	},
	playOpen: () => void playAppSound("open"),
	playCreate: () => void playAppSound("create"),
	playUpdate: () => void playAppSound("update"),
	playDelete: () => void playAppSound("delete"),
	playCancel: () => void playAppSound("cancel"),
	playComplete: () => void playAppSound("complete"),
	playArchive: () => void playAppSound("archive"),
};

export function useSound() {
	return sounds;
}
