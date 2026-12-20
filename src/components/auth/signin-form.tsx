import { OrbitBackground } from "@/components/layout/orbit-background";
import { ListTodo, Repeat, ShieldCheck, Target } from "lucide-react";
import Image from "next/image";
import { GoogleSignInButton } from "./google-signin-button";

const features = [
	{ icon: ListTodo, label: "Tarefas" },
	{ icon: Repeat, label: "Hábitos" },
	{ icon: Target, label: "Metas" },
];

export default function SignInForm() {
	return (
		<div className="relative flex justify-center items-center px-5 py-12 w-full min-h-dvh overflow-hidden isolate">
			{/* Fundo: brilho e órbitas decorativas */}
			<OrbitBackground />

			<div className="flex flex-col items-center glass-strong shadow-glass-lg px-6 sm:px-10 py-10 border rounded-3xl w-full max-w-sm sm:max-w-md text-center motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700">
				<Image
					src="/icon-512x512.png"
					alt=""
					width={80}
					height={80}
					priority
					className="shadow-2xl shadow-primary/20 mb-5 rounded-[1.4rem] ring-1 ring-white/10"
				/>
				<h1 className="font-semibold text-muted-foreground text-sm uppercase tracking-[0.3em]">
					Orbia
				</h1>

				<p className="mt-6 font-bold text-3xl sm:text-4xl text-balance leading-tight tracking-tight">
					Rotina, foco e{" "}
					<span className="text-primary">progresso</span> em um só
					lugar
				</p>
				<p className="mt-3 text-muted-foreground text-base text-balance">
					Organize tarefas, hábitos e metas e acompanhe sua evolução
					dia após dia.
				</p>

				<ul className="flex flex-wrap justify-center gap-2 mt-6">
					{features.map(({ icon: Icon, label }) => (
						<li
							key={label}
							className="inline-flex items-center gap-1.5 glass shadow-glass px-3 py-1 border rounded-full text-muted-foreground text-xs"
						>
							<Icon
								className="size-3.5 text-primary"
								aria-hidden
							/>
							{label}
						</li>
					))}
				</ul>

				<form
					className="mt-10 w-full"
					action={async () => {
						"use server";
						const { signIn } = await import("@/auth");
						await signIn("google", { redirectTo: "/" });
					}}
				>
					<GoogleSignInButton />
				</form>

				<p className="inline-flex items-center gap-1.5 mt-4 text-muted-foreground text-xs">
					<ShieldCheck className="size-3.5" aria-hidden />
					Acesso seguro com sua conta Google
				</p>
			</div>
		</div>
	);
}
