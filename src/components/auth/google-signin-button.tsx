"use client";

import { Loader2 } from "lucide-react";
import Image from "next/image";
import { useFormStatus } from "react-dom";

/** Botão de envio do login com Google; mostra carregamento enquanto redireciona. */
export function GoogleSignInButton() {
	const { pending } = useFormStatus();

	return (
		<button
			type="submit"
			disabled={pending}
			className="inline-flex justify-center items-center gap-3 bg-white/90 hover:bg-white disabled:opacity-70 shadow-[0_8px_20px_-10px_rgba(0,0,0,0.35),inset_0_1px_0_0_rgba(255,255,255,0.9)] backdrop-blur-md px-5 border border-white/60 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background w-full h-12 font-medium text-[15px] text-zinc-900 transition active:scale-[0.98] disabled:cursor-wait"
		>
			{pending ? (
				<Loader2 className="size-5 animate-spin" aria-hidden />
			) : (
				<Image
					src="/google.svg"
					alt=""
					width={20}
					height={20}
					priority
				/>
			)}
			{pending ? "Redirecionando..." : "Continuar com Google"}
		</button>
	);
}
