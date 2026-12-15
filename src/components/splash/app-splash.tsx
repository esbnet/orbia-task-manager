/**
 * Splash animada do app instalado (PWA). Continua a splash nativa do Android,
 * que mostra o ícone sobre `background_color` do manifest: começa igual (mesmo
 * fundo, logo no centro) e anima a órbita, o nome e a saída.
 *
 * É HTML e CSS puros, renderizados no servidor: aparecem antes de o JavaScript
 * carregar. Animações em `globals.css` (`.app-splash`).
 *
 * Quando aparece: só no app instalado (display-mode standalone), uma vez por
 * abertura. Para ver no navegador, abra qualquer página com `?splash`.
 */

/** Decide antes da primeira pintura se a splash deve aparecer. */
const SPLASH_SCRIPT = `(function(){var d=document.documentElement;try{var forced=/[?&]splash(=|&|$)/.test(location.search);var standalone=window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;var seen=sessionStorage.getItem("orbia:splash");if(!forced&&(!standalone||seen)){d.classList.add("splash-off");return}sessionStorage.setItem("orbia:splash","1")}catch(e){d.classList.add("splash-off")}})();`;

export function AppSplash() {
	return (
		<>
			<script
				// biome-ignore lint/security/noDangerouslySetInnerHtml: script fixo, sem dados do usuário
				dangerouslySetInnerHTML={{ __html: SPLASH_SCRIPT }}
			/>
			<div className="app-splash" aria-hidden="true">
				{/* Só o logo ocupa o centro, na mesma posição do ícone da splash nativa. */}
				<div className="app-splash__mark">
					<div className="app-splash__glow" />
					<div className="app-splash__ripple" />
					<div className="app-splash__ripple app-splash__ripple--late" />
					<svg
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
						className="app-splash__logo"
					>
						<title>Orbia</title>
						<g className="app-splash__arcs">
							<path d="M20.341 6.484A10 10 0 0 1 10.266 21.85" />
							<path d="M3.659 17.516A10 10 0 0 1 13.74 2.152" />
							<circle
								cx="19"
								cy="5"
								r="2"
								className="app-splash__planet"
							/>
							<circle
								cx="5"
								cy="19"
								r="2"
								className="app-splash__planet app-splash__planet--late"
							/>
						</g>
						<circle
							cx="12"
							cy="12"
							r="3"
							className="app-splash__core"
						/>
					</svg>

					<div className="app-splash__text">
						<p className="app-splash__name">Orbia</p>
						<p className="app-splash__tagline">
							Rotina, foco e progresso
						</p>
					</div>
				</div>

				<div className="app-splash__bar">
					<span />
				</div>
			</div>
		</>
	);
}
