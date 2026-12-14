import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Imagem Docker pequena: só o necessário para "node server.js" (ver Dockerfile).
  output: "standalone",
  poweredByHeader: false,
  // Identifica cada build. Um separador aberto com uma versão anterior é recarregado em vez de falhar
  // (por exemplo, formulários que chamam Server Actions de uma build que já não existe). Definido pelo Dockerfile.
  deploymentId: process.env.NEXT_DEPLOYMENT_ID || undefined,
  reactStrictMode: true,
  experimental: {
    // Comprovativos (licenças e exames) até 10 MB passam por Server Actions e pelo proxy.
    serverActions: { bodySizeLimit: "11mb" },
    proxyClientMaxBodySize: "11mb",
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
