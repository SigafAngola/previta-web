# previta-web

Frontend do **PREVITA** (saúde ocupacional), um produto **SIGAF**. Next.js 16 com arquitectura hexagonal; consome a PREVITA API (`../../BackEnd/previta-api`). Arquitectura em [`docs/arquitectura.md`](docs/arquitectura.md).

## Pré-requisitos

- Node.js 20.9 ou superior
- A PREVITA API a correr (Docker ou `dotnet run`; ver o README do `previta-api`)

## Arrancar em desenvolvimento

```bash
npm ci
cp .env.example .env.local   # aponte PREVITA_API_URL para a API
npm run dev                  # http://localhost:3000
```

Entre com o administrador inicial da API (`BOOTSTRAP_ADMIN_EMAIL` no `.env` da API).

## Arrancar em Docker

```bash
cp .env.example .env         # PREVITA_API_URL: http://localhost:8080 ou o URL da API que está no ar
docker compose up -d --build # http://127.0.0.1:3001 (a 3000 é do Grafana)
```

O container chama a API pelo URL em `PREVITA_API_URL`, como qualquer cliente: não entra em nenhuma rede Docker do `previta-api`. Usa a rede da própria máquina (`network_mode: host`), por isso `http://localhost:8080` chega a uma API local e um URL público funciona igual. O frontend escuta em `BIND_ADDRESS:WEB_HOST_PORT`.

## Variáveis de ambiente

As variáveis principais são lidas em runtime pelo servidor (a mesma build serve qualquer ambiente). `BAIKAPAY_IDENTITY_API_URL` é opcional e usa o endereço oficial por omissão.

| Variável | Para quê |
| --- | --- |
| `PREVITA_API_URL` | URL base da API, sem `/api/v1` |
| `PREVITA_API_TIMEOUT_MS` | Tempo máximo de cada pedido à API (1000 a 120000) |
| `SESSION_COOKIE_SECURE` | `true` em produção (HTTPS); `false` só em `http://localhost` |
| `BAIKAPAY_IDENTITY_API_URL` | Serviço HTTPS para consultas de NIF/BI (opcional; omissão: `https://identidade.baikapay.tech`) |

Na criação de empresas e colaboradores, a consulta de NIF/BI só é enviada ao serviço BaikaPay depois de o utilizador accionar o botão de consulta. O pedido é feito pelo servidor Next.js, não pelo browser.

O Docker usa mais algumas (`BIND_ADDRESS`, `WEB_HOST_PORT`, `WEB_IMAGE`, `LOG_*`), descritas no `.env.example`.

## Verificações

```bash
npm run check   # tipos, lint (inclui fronteiras hexagonais) e testes
npm run build
```

## O que existe

| Rota | Permissão | O quê |
| --- | --- | --- |
| `/login` | — | Login com email e password |
| `/registar` | — | Registo público: cria a organização e quem a regista fica Administrador |
| `/organizacao` | — / `org.organization.manage` | Dados da organização activa, mudar o nome (Administrador) e escolha entre organizações |
| `/` | — | Painel com totais de empresas, trabalhadores e membros |
| `/empresas`, `/empresas/nova`, `/empresas/[id]` | `org.companies.read` / `.manage` | Listagem; registo; detalhe com o limite de trabalhadores (`org.companies.limits.manage`, só Administrador) |
| `/trabalhadores`, `/trabalhadores/novo`, `/trabalhadores/novo/em-massa`, `/trabalhadores/[id]` | `org.workers.read` / `.manage` | Listagem por empresa e estado; admissão individual ou importação em massa por CSV preenchido a partir do modelo (Nome, Documento e Função); edição, desactivar e reactivar |
| `/membros`, `/membros/novo`, `/membros/[id]` | `identity.members.read` / `.manage` | Membros com um papel (Administrador, Gestor ou Utilizador) e as empresas a que têm acesso |
| `/suporte` | `org.support.read` | Encontrar um erro pela "Referência" mostrada ao utilizador, e erros recentes da organização |
| `/conta` | — | Perfil, sessões activas, terminar sessões |
