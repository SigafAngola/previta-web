# Arquitectura do previta-web

Frontend do PREVITA (produto SIGAF) em Next.js 16 (App Router), com arquitectura hexagonal (portas e adaptadores). Consome a PREVITA API (`previta-api`).

## Camadas

```
src/
  core/          Hexágono. Domínio, portas e casos de uso. TypeScript puro: sem React, Next.js, fetch nem process.env.
    shared/        Result, AppError (códigos estáveis da API), paginação, validação
    security/      Permissões e papéis (espelho de Permissions.cs e Roles.cs da API)
    identity/      Sessão, utilizador actual, membros: domain.ts, ports.ts, use-cases.ts
    organization/  Empresas
    platform/      Tenants (organizações contratantes)
  adapters/      Adaptadores conduzidos (implementam as portas do core)
    previta-api/   Cliente HTTP da API, DTOs e repositórios
    session/       Sessão em cookies httpOnly
  composition/   Raiz de composição: liga portas a adaptadores e lê a configuração
  ui/            Componentes React reutilizáveis. Recebem dados e Server Actions por props
  app/           Adaptador condutor: rotas, páginas e Server Actions do Next.js
  proxy.ts       Antes de cada pedido: exige sessão e renova o access token
```

Regras de dependência, verificadas pelo `eslint.config.mjs` e pelo `tests/architecture.test.ts`:

| Camada | Pode importar |
| --- | --- |
| `core` | só `core` |
| `adapters` | `core` |
| `ui` | `core`, `ui` |
| `composition` | `core`, `adapters` |
| `app`, `proxy.ts` | tudo |

## Fluxo de um pedido

1. O browser só fala com o servidor Next.js. Nunca chama a API nem vê os tokens.
2. O `proxy.ts` lê o cookie `previta_session`. Sem sessão, manda para `/login`. Perto da expiração, renova o par de tokens (`POST /auth/refresh`) e grava o cookie novo.
3. A página ou Server Action pede um caso de uso ao `container()`. O caso de uso valida (mesmas regras da API) e chama a porta.
4. O adaptador `previta-api` faz o pedido com `Authorization`, `X-Tenant-Id` e `X-Correlation-Id`, e traduz `application/problem+json` num `AppError` pelo `code`.
5. Erros de sessão (`AUTH.*`) levam a `/sessao/terminar`, que apaga os cookies. Falta de organização (`TENANT.REQUIRED`, `TENANT.NOT_MEMBER`) leva à escolha da organização.

## Sessão

- Cookie `previta_session`: httpOnly, `SameSite=Lax`, `Secure` em produção, expira com o refresh token. Cookie `previta_tenant`: organização activa, enviada no `X-Tenant-Id`.
- O refresh token só pode ser usado uma vez: reutilizá-lo revoga a sessão na API. O proxy partilha a renovação entre pedidos em paralelo dentro do mesmo processo. Com várias réplicas do frontend é preciso afinidade de sessão.
- Quem autoriza é sempre a API. As permissões no frontend só escondem acções.

## Falhas conhecidas da API para o frontend

- `/auth/me` devolve só o `tenantId` de cada membership. Por isso a escolha de organização mostra o identificador, não o nome.
- Não há listagem de tenants: a área da plataforma abre uma organização pelo identificador.
