# 🌟 Orbia - Task Manager com Clean Architecture

> Uma aplicação completa de gerenciamento de tarefas, hábitos e rotina diária implementada com **Clean Architecture** e princípios **SOLID**, demonstrando boas práticas de desenvolvimento de software.

![Tela da aplicação](./src/assets/tela.png)

## 🎯 Sobre o Projeto

**Orbia** é uma aplicação **full-stack** de produtividade pessoal que combina gerenciamento de tarefas, tracking de hábitos e organização da rotina diária. Desenvolvida para demonstrar a implementação prática da **Clean Architecture** em um contexto real, oferece uma arquitetura robusta e escalável.

### 🎆 Diferenciais
- **Arquitetura Limpa**: Implementação completa dos princípios SOLID
- **PWA Ready**: Funciona offline e pode ser instalada como app
- **Responsivo**: Interface adaptada para desktop e mobile
- **Analytics**: Dashboard com métricas e insights de produtividade
- **Organização Avançada**: Ferramentas de foco e estimativa de tempo

### ✨ Funcionalidades

#### 📝 **Tarefas (Todos)**
- ✅ Criar tarefas pontuais ou recorrentes (diária, semanal, mensal ou a cada N dias)
- ✅ Interromper a recorrência (com confirmação): a tarefa sai da lista e o histórico é mantido; dá para desfazer pelo aviso ou em "Interrompidas"
- ✅ Gerenciar subtarefas
- ✅ Prazo (tarefas pontuais) e duração estimada
- ✅ Plano do dia: até 3 tarefas de foco, carga de hoje comparada ao tempo livre, prazos vencidos ou próximos e revisão do foco que ficou pendente
- ✅ Horário opcional nas tarefas: com a duração estimada vira um bloco (14:00–15:30); tarefas com horário aparecem primeiro, em ordem cronológica
- ✅ Agenda do dia: o que está acontecendo agora ou a próxima tarefa, horários que passaram, blocos sobrepostos e intervalos livres com sugestão de tarefa que cabe; o lembrete da manhã abre com a agenda
- ✅ Aviso push 10 min antes do horário das tarefas com hora marcada
- ✅ Início e fim do dia (opcional): mostra quanto tempo resta contra o que falta fazer e limita os intervalos livres da agenda
- ✅ Analytics do horário planejado: quanto sai no horário, atraso típico e comparação entre manhã, tarde e noite
- ✅ Marcar como concluída com log de histórico
- ✅ Sistema de prioridades
- ✅ Controle de conclusão
- ✅ Organização por tags

#### 🔄 **Hábitos (Habits)**
- ✅ Criar hábitos recorrentes
- ✅ Sistema de reset de progresso (diário, semanal, mensal)
- ✅ Tracking contínuo sem ocultar hábitos
- ✅ Níveis de dificuldade
- ✅ Histórico de períodos e conclusões
- ✅ Métricas de consistência
- ✅ Objetivo de **adquirir** ou **abandonar** o hábito: a tendência mostra se ele está se aproximando ou se afastando do êxito (estatísticas, relatório semanal e indicadores)

#### 🎯 **Metas (Goals)**
- ✅ Metas com data-alvo, prioridade e status
- ✅ Finalizar meta com confirmação: registra a data de encerramento, se foi alcançada ou não e um comentário opcional (o que aprendi / o que faltou)
- ✅ Etapas (milestones) com data: o progresso da meta é a fração de etapas concluídas
- ✅ Ritmo da meta (adiantada, no ritmo, atrasada) comparando as etapas concluídas com as previstas até hoje
- ✅ Plano de ação (WOOP / "se… então…"): obstáculo provável e reação planejada, lembrados no card quando a meta atrasa
- ✅ Vínculo de tarefas e hábitos a uma meta

#### 🏷️ **Sistema de Tags**
- ✅ Criação e gerenciamento de tags
- ✅ Cores personalizadas
- ✅ Associação com tarefas
- ✅ Quadro com uma categoria por vez (hábitos, tarefas ou metas), lembrando a última escolhida

#### 📈 **Analytics & Insights**
- ✅ Dashboard de indicadores
- ✅ Análise de desempenho
- ✅ Relatórios semanais
- ✅ Tracking de tempo
- ✅ Metas e progresso

#### 🎯 **Ferramentas de Organização**
- ✅ Organizador de tarefas
- ✅ Modo foco
- ✅ Estimador de tempo
- ✅ Configurações personalizadas (tema, idioma, layout da home, fuso horário)

## 🏗️ Arquitetura

O projeto segue **Clean Architecture** e está migrando de use cases granulares (uma pasta por caso de uso em `application/`) para **módulos por feature** em `src/modules/`. Cada módulo expõe um facade (`TodoModule`, `HabitModule`, `GoalModule`, `TagModule`) que as rotas de API chamam diretamente.

### Fluxo de uma requisição

```
Página / componente
  → hook (src/hooks, TanStack Query)
  → API Route (src/app/api)            # auth, validação Zod, sanitização
  → Module facade (src/modules/<x>)    # regras de negócio em use-cases.ts
  → Repositório Prisma (src/infra/database/prisma)
  → PostgreSQL
```

### Estrutura

```
📁 src/
├── 🎯 domain/            # Entidades, value objects, interfaces de repositório,
│                         # serviços de domínio (períodos e streaks de hábitos)
├── 🧩 modules/           # Módulos por feature (arquitetura atual)
│   ├── todo/             #   index.ts (facade), use-cases.ts, types.ts, repository.ts
│   ├── habit/
│   ├── goal/
│   ├── tag/
│   └── user-config/
├── 🔧 application/       # Use cases ainda não migrados para modules/
│   ├── use-cases/        #   habit (analytics), task (tarefas ativas),
│   │                     #   todo-subtask
│   └── dto/
├── 🔌 infra/             # Infraestrutura
│   ├── database/prisma/  #   Repositórios Prisma e cliente
│   ├── repositories/     #   Repositórios HTTP e em memória
│   ├── di/               #   UseCaseFactory
│   └── validation/       #   Schemas Zod e InputSanitizer
├── 🖥️ app/               # Next.js App Router
│   ├── api/              #   API Routes
│   ├── (home)/           #   Páginas autenticadas
│   ├── auth/             #   Login
│   └── docs/             #   Swagger UI
├── ⚛️ components/        # Componentes React por feature + ui/ (shadcn)
├── 🔗 contexts/          # React Context
├── 🪝 hooks/             # Hooks de dados (React Query)
├── 🌐 i18n/              # Internacionalização
└── 📚 lib/               # Utilitários (datas, recorrência, query client)
```

### 🎯 Princípios SOLID Aplicados

- **S** - Single Responsibility: Cada classe tem uma única responsabilidade
- **O** - Open/Closed: Extensível sem modificar código existente
- **L** - Liskov Substitution: Implementações podem ser substituídas
- **I** - Interface Segregation: Interfaces específicas e coesas
- **D** - Dependency Inversion: Dependências abstraídas por interfaces

## 🛠️ Tecnologias

### Frontend
- **Next.js 15** (App Router) e **React 19**
- **TypeScript**
- **Tailwind CSS 4**, **shadcn/ui** e **Radix UI**
- **TanStack Query** - Estado servidor e cache
- **date-fns** - Manipulação de datas
- **Recharts** - Gráficos
- **next-themes** - Tema claro/escuro
- **PWA** - Instalável como app

### Backend
- **Next.js API Routes**
- **Prisma 7** + **PostgreSQL** (local via Docker, produção no Supabase)
- **NextAuth v5** - Login com Google, sessão JWT
- **Zod** - Validação de entrada
- **Swagger** - Documentação da API

### Qualidade
- **Vitest** + Testing Library
- **Biome** e **ESLint**

## 🔗 API Endpoints

Todas as rotas exigem login (a `middleware.ts` responde `401` sem sessão), exceto `/api/cron/*`, protegida pelo `CRON_SECRET`.

### 📝 Todos
```http
GET    /api/todos                          # Listar tarefas
POST   /api/todos                          # Criar tarefa
PUT    /api/todos                          # Atualizar tarefa
PATCH  /api/todos                          # Atualizar campos da tarefa (inclui dueDate, estimatedMinutes e scheduledTime; null limpa)
DELETE /api/todos?id={id}                  # Deletar tarefa
POST   /api/todos/{id}/complete            # Concluir tarefa (com log)
POST   /api/todos/{id}/complete-pontual    # Concluir tarefa pontual
POST   /api/todos/{id}/end-recurrence      # Interromper recorrência (tarefa sai das listas)
POST   /api/todos/{id}/resume-recurrence   # Desfazer a interrupção
GET    /api/todos/ended                    # Tarefas com recorrência interrompida
GET    /api/todos/day-plan                 # Plano do dia (foco, agenda, carga, prazos, pendências do foco anterior)
POST   /api/todos/{id}/focus               # Pôr no foco de hoje (máx. 3; 409 quando cheio)
DELETE /api/todos/{id}/focus               # Tirar do foco
GET    /api/todos/logs/count               # Conclusões do usuário (contadores)
```

### 🔄 Hábitos
```http
GET    /api/habits                         # Listar hábitos
POST   /api/habits                         # Criar hábito
PUT    /api/habits                         # Atualizar hábito
PATCH  /api/habits                         # Atualizar campos do hábito
DELETE /api/habits?id={id}                 # Deletar hábito
GET    /api/habits/{id}                    # Detalhar hábito
PATCH  /api/habits/{id}                    # Atualizar hábito
DELETE /api/habits/{id}                    # Deletar hábito
PATCH  /api/habits/{id}/archive            # Arquivar hábito
PATCH  /api/habits/{id}/complete           # Marcar como concluído
DELETE /api/habits/{id}/complete           # Desfazer conclusão
POST   /api/habits/{id}/register           # Registrar ocorrência
POST   /api/habits/register                # Registrar ocorrência (id no corpo)
GET    /api/habits/{id}/stats              # Estatísticas do hábito (inclui tendência rumo ao êxito)
GET    /api/habits/available               # Hábitos disponíveis
PATCH  /api/habits/reorder                 # Reordenar
GET    /api/habits/tags                    # Hábitos por tags
GET    /api/habits/tags/stats              # Estatísticas por tag
POST   /api/habits/cleanup-periods         # Limpar períodos
GET    /api/habit-periods?since=AAAA-MM-DD # Períodos de hábitos do usuário com os registros recentes
```

### 🎯 Metas
```http
GET    /api/goals                          # Listar metas
POST   /api/goals                          # Criar meta
GET    /api/goals/{id}                     # Detalhar meta
PUT    /api/goals/{id}                     # Atualizar meta
DELETE /api/goals/{id}                     # Deletar meta
POST   /api/goals/{id}/finish              # Finalizar meta (alcançada ou não, com comentário)
GET    /api/goals/{id}/tasks               # Tarefas vinculadas
POST   /api/goals/{id}/tasks               # Vincular tarefa
PUT    /api/goals/{id}/tasks               # Substituir vínculos
DELETE /api/goals/{id}/tasks/{taskId}      # Desvincular tarefa
GET    /api/goals/{id}/milestones          # Listar etapas
POST   /api/goals/{id}/milestones          # Criar etapa
PATCH  /api/goals/{id}/milestones/{milestoneId} # Editar, concluir ou reabrir etapa
DELETE /api/goals/{id}/milestones/{milestoneId} # Excluir etapa
PATCH  /api/goals/{id}/milestones/reorder  # Reordenar etapas
```

### 🏷️ Tags
```http
GET    /api/tags                           # Listar tags
POST   /api/tags                           # Criar tag
PATCH  /api/tags                           # Atualizar tag (id, name e/ou color no corpo)
DELETE /api/tags?id={id}                   # Deletar tag
```

### 📋 Subtarefas
```http
GET    /api/todo-subtasks?todoId={id}      # Listar por tarefa
POST   /api/todo-subtasks                  # Criar subtarefa
PATCH  /api/todo-subtasks                  # Atualizar subtarefa
DELETE /api/todo-subtasks?id={id}          # Deletar subtarefa
```

### 📊 Logs, analytics e outros
```http
GET    /api/todo-logs?since=AAAA-MM-DD     # Conclusões de tarefas do usuário (criadas ao concluir a tarefa)
GET|POST /api/habit-logs                   # Logs de conclusão de hábitos
GET      /api/active-tasks                 # Tarefas ativas
GET      /api/analytics?range=week|month|quarter  # Analytics do período (histórico real) com sugestões de gestão
GET      /api/analytics/habits             # Analytics de hábitos (inclui tendência rumo ao êxito)
GET|PUT  /api/user/config                  # Configurações do usuário
```

### 🔔 Notificações push
```http
GET    /api/push/subscription              # Chave pública VAPID (null se o servidor não estiver configurado)
POST   /api/push/subscription              # Inscrever este aparelho (PushSubscription do navegador)
DELETE /api/push/subscription              # Cancelar a inscrição deste aparelho ({ endpoint })
GET    /api/cron/reminders?slot=morning|evening  # Lembretes das 8h e das 18h (só o cron da Vercel, com CRON_SECRET)
GET    /api/cron/reminders?slot=upcoming    # Aviso antes do horário das tarefas (GitHub Actions a cada 5 min, com CRON_SECRET)
```

O usuário ativa e desativa as notificações de cada aparelho no menu do usuário. Os crons estão em `vercel.json` (11h e 21h UTC, ou seja, 8h e 18h em São Paulo). De manhã o lembrete traz tarefas atrasadas, o que vence hoje, recorrentes do dia e metas e marcos vencidos ou nos próximos 3 dias; no fim da tarde, o que falta hoje, o que vence amanhã, hábitos de adquirir sem registro e as atrasadas.

O aviso de horário ("Reunião · 🕑 14:00–15:00 · em 8 min") é disparado pelo workflow `.github/workflows/task-reminders.yml`, a cada 5 minutos. Ele avisa as tarefas pendentes hoje com horário entre 10 min à frente e 10 min atrás (o GitHub pode atrasar execuções agendadas) e grava `reminderSentFor` na tarefa para não repetir o aviso daquele dia e horário. Para ativar, crie no repositório os segredos `ORBIA_APP_URL` (URL pública do app) e `CRON_SECRET` (o mesmo valor da Vercel). Agendamentos do GitHub só rodam a partir do branch padrão.

### 📚 Documentação da API

A documentação completa da API está disponível via Swagger:

```http
GET /docs                   # Interface Swagger UI
GET /api/docs               # Especificação OpenAPI JSON
```

Acesse `http://localhost:3000/docs` para explorar os endpoints interativamente.

## 🚀 Setup e Implantação

### Pré-requisitos
- Node.js 20+
- pnpm
- Docker (para o PostgreSQL local)
- Credenciais OAuth do Google

### 1️⃣ Clonagem e Instalação
```bash
git clone https://github.com/esbnet/orbia-task-manager.git
cd orbia-task-manager
pnpm install
```

### 2️⃣ Banco de dados local
```bash
# Sobe o PostgreSQL 16 definido no docker-compose.yml
docker compose up -d
```

### 3️⃣ Variáveis de Ambiente
Crie um arquivo `.env` na raiz:
```env
# Banco de desenvolvimento (lido por scripts/db-config.js)
DEV_DATABASE_URL="postgresql://..."
DEV_DIRECT_URL="postgresql://..."

# Banco de produção
PROD_DATABASE_URL="postgresql://..."
PROD_DIRECT_URL="postgresql://..."

# Autenticação
AUTH_SECRET="sua-chave-secreta"
NEXTAUTH_URL="http://localhost:3000"
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."

# Notificações push (gere as chaves com: npx web-push generate-vapid-keys)
VAPID_PUBLIC_KEY="..."
VAPID_PRIVATE_KEY="..."
VAPID_SUBJECT="https://seu-dominio"   # URL https do site ou mailto:
CRON_SECRET="..."                     # A Vercel e o GitHub Actions enviam em Authorization: Bearer nas chamadas dos crons
```

O script `scripts/db-config.js` escolhe as URLs de desenvolvimento ou produção e é executado automaticamente por `pnpm dev` e `pnpm build`.

Variáveis opcionais:
- `ENABLE_DEV_AUTH_FALLBACK=false` desliga o usuário de teste usado em desenvolvimento quando não há sessão
- `HOME_LAYOUT_VARIANT=openclaw` ativa o layout alternativo da home para todos os usuários

### 4️⃣ Desenvolvimento
```bash
# Aplica o schema no banco de desenvolvimento
pnpm db:push:dev

# Inicia o servidor em http://localhost:3000
pnpm dev
```

### 5️⃣ Build e Deploy
```bash
# Build de produção (gera o cliente Prisma, aplica migrações e roda o seed)
pnpm build

# Inicia em produção
pnpm start
```

### 🐳 Docker
```bash
docker build -t orbia-task-manager .
docker run -p 3000:3000 --env-file .env orbia-task-manager
```

### ☁️ Deploy na Vercel
O projeto tem `vercel.json` e pode ser publicado com `vercel --prod`.

### 📋 Scripts de banco
```bash
pnpm db:dev          # Configura para o banco de desenvolvimento
pnpm db:prod         # Configura para o banco de produção
pnpm db:push:dev     # Aplica o schema em desenvolvimento
pnpm db:push:prod    # Aplica o schema em produção
pnpm db:studio       # Abre o Prisma Studio
pnpm prisma:seed     # Popula dados iniciais
```

## 🧪 Testes
```bash
pnpm test            # Executa os testes (Vitest)
pnpm test:watch      # Modo watch
pnpm test:ui         # Interface do Vitest
```

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 👨‍💻 Autor

**Esbnet** - [GitHub](https://github.com/esbnet)

---

⭐ **Se este projeto te ajudou, deixe uma estrela!**



🔧 Configuração Atual:
Desenvolvimento (Local):
Provider: postgresql

Database: postgresql://admin:admin123@localhost:5432/taskmanager

Usa directUrl para melhor performance

Produção (Supabase):
Provider: postgresql

Database: Supabase PostgreSQL na nuvem

Connection pooling otimizado

📋 Scripts disponíveis:
```bash
# Configurar para desenvolvimento (PostgreSQL local)
npm run db:dev

# Configurar para produção (PostgreSQL Supabase)
npm run db:prod

# Push do schema para desenvolvimento
npm run db:push:dev

# Push do schema para produção  
npm run db:push:prod
```

🎯 Benefícios:
✅ Consistência: PostgreSQL em ambos ambientes
✅ Recursos avançados: Arrays, JSON, etc. em desenvolvimento
✅ Paridade: Mesmo comportamento local e produção
✅ Alternância fácil: Scripts automatizados

teste
