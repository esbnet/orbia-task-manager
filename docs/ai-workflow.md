# Workflow de IA do Orbia

Ferramentas em uso: **Claude Code** e **GitHub Copilot**. As duas leem as mesmas regras; nada é duplicado.

## Onde fica cada coisa

| O quê | Arquivo | Copilot | Claude Code |
|---|---|---|---|
| Regras gerais do projeto | `.github/copilot-instructions.md` | lê direto | importado por `CLAUDE.md` |
| Regras de API Routes | `.github/instructions/api-routes.instructions.md` | aplica em `src/app/api/**` | importado por `CLAUDE.md` |
| Regras de Prisma e dados | `.github/instructions/prisma-data.instructions.md` | aplica em `prisma/**` e repositórios | importado por `CLAUDE.md` |
| Workflows do projeto | `.claude/skills/criar-endpoint/`, `.claude/skills/migrar-para-modulo/` | lê como skills | lê como skills |
| Skills de terceiros | `.agents/skills/` (links em `.claude/skills/`), versões em `skills-lock.json` | lê via `.claude/skills` | lê via `.claude/skills` |
| Ponto de entrada do Claude | `CLAUDE.md` | não usa | lê direto |

Contexto do código para as ferramentas: `docs/codebase-overview.md`.

## Como alterar

- **Mudou uma regra do projeto?** Edite `.github/copilot-instructions.md` (ou o arquivo de `.github/instructions/` da área). Não copie a regra para `CLAUDE.md`.
- **Nova regra para um tipo de arquivo?** Crie `.github/instructions/<area>.instructions.md` com `applyTo` no frontmatter e acrescente uma linha `@.github/instructions/<area>.instructions.md` em `CLAUDE.md`.
- **Novo workflow repetível?** Crie `.claude/skills/<nome>/SKILL.md` com `name` e `description` no frontmatter. A `description` diz quando usar a skill.
- **Nova skill de terceiros?** Instale com o gerenciador de skills, que atualiza `.agents/skills/` e `skills-lock.json`.
- **Arquitetura mudou?** Atualize `docs/codebase-overview.md` e a seção "Arquitetura" de `.github/copilot-instructions.md`.

## Histórico

Configurações removidas em dezembro de 2026 por estarem duplicadas ou sem uso:

- `.codex/`: cópia idêntica de `.github/`, não lida pelo Codex.
- `.kilocodemodes`: modo de frontend do Kilo Code.
- `.github/prompts/` e `.github/agents/`: substituídos pelas skills em `.claude/skills/`.
- `docs/PROMPT.md`: movido para `docs/history/PROMPT.md`.
