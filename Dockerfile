# syntax=docker/dockerfile:1
# Imagem multi-stage do previta-web (Next.js em modo standalone).
# Runtime: só node + o output standalone, utilizador não-root (node, uid 1000).
# A configuração (PREVITA_API_URL, ...) é lida em runtime: a mesma imagem serve qualquer ambiente.

ARG NODE_VERSION=24-alpine

FROM node:${NODE_VERSION} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

FROM node:${NODE_VERSION} AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Identificador desta build (ver deploymentId no next.config.ts). Por omissão, a data e hora do build.
ARG NEXT_DEPLOYMENT_ID
# public/ é opcional no projecto; garante que existe para o COPY do runtime.
RUN mkdir -p public && NEXT_DEPLOYMENT_ID="${NEXT_DEPLOYMENT_ID:-$(date -u +%Y%m%d%H%M%S)}" npm run build

FROM node:${NODE_VERSION} AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
# Sem sessão, "/" responde com um redirect para /login sem chamar a API: serve para saber se o Next está vivo.
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/',{redirect:'manual'}).then(r=>process.exit(r.status<500?0:1),()=>process.exit(1))"
CMD ["node", "server.js"]
