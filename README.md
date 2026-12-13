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
cp .env.example .env         # PREVITA_API_URL=http://api:8080 e INFRA_NETWORK igual à do previta-api
docker compose up -d --build # http://127.0.0.1:3001 (a 3000 é do Grafana)
```

A API (`docker-compose.prod.yml` do `previta-api`) tem de estar a correr na mesma rede.

## Variáveis de ambiente

Todas obrigatórias, lidas em runtime pelo servidor (a mesma build serve qualquer ambiente). Sem uma delas, o servidor responde com erro e diz qual falta.

| Variável | Para quê |
| --- | --- |
| `PREVITA_API_URL` | URL base da API, sem `/api/v1` |
| `PREVITA_API_TIMEOUT_MS` | Tempo máximo de cada pedido à API (1000 a 120000) |
| `SESSION_COOKIE_SECURE` | `true` em produção (HTTPS); `false` só em `http://localhost` |

O Docker usa mais algumas (`INFRA_NETWORK`, `BIND_ADDRESS`, `WEB_HOST_PORT`, `WEB_IMAGE`, `LOG_*`), descritas no `.env.example`.

## Verificações

```bash
npm run check   # tipos, lint (inclui fronteiras hexagonais) e testes
npm run build
```

## O que existe

| Rota | Permissão | O quê |
| --- | --- | --- |
| `/login` | — | Login com email e password |
| `/organizacao` | — | Escolha da organização activa (várias memberships) |
| `/` | — | Painel com totais |
| `/empresas`, `/empresas/nova`, `/empresas/[id]` | `org.companies.read` / `.manage` | Listagem com pesquisa, filtro, ordenação e paginação; registo; detalhe |
| `/membros`, `/membros/novo` | `identity.members.read` / `.manage` | Listagem com filtros; novo membro com papéis e âmbito de empresas |
| `/plataforma`, `/plataforma/organizacoes/[id]` | `platform.tenants.manage` | Criar organização, abrir por identificador, primeiro administrador |
| `/conta` | — | Perfil, sessões activas, terminar sessões |
