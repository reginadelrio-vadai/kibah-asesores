/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Plantillas de corretaje (Word/Excel) que las rutas leen con fs: Vercel solo empaqueta lo que se le indica.
    outputFileTracingIncludes: {
      '/api/captaciones/[id]/contrato': ['./src/lib/plantillas/corretaje/**'],
      '/api/captaciones/[id]/template-carga': ['./src/lib/plantillas/corretaje/**'],
    },
  },
};

export default nextConfig;
