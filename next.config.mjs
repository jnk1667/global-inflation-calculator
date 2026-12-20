function supabaseConnectSources() {
  const sources = ["https://*.supabase.co", "wss://*.supabase.co"]
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!raw) return sources
  try {
    const origin = new URL(raw).origin
    sources.push(origin)
    if (origin.startsWith("https://")) {
      sources.push(`wss://${origin.slice("https://".length)}`)
    }
  } catch {
    // Ignore invalid build-time URLs; the wildcard covers hosted Supabase.
  }
  return sources
}

function contentSecurityPolicy() {
  const isPreview = process.env.VERCEL_ENV === "preview"
  const previewScript = isPreview ? " https://vercel.live" : ""
  const previewConnect = isPreview ? " https://vercel.live wss://ws-us3.pusher.com" : ""
  const previewFrame = isPreview ? " https://vercel.live" : ""

  // Practical CSP: Next.js hydration, JSON-LD, GA inline config, and AdSense
  // require 'unsafe-inline'/'unsafe-eval' without a nonce middleware. Host
  // allowlists still block injected third-party script/style/frame origins.
  // AdSense domains change over time; Google-owned wildcards keep ads working.
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://pagead2.googlesyndication.com https://*.googlesyndication.com https://www.googletagmanager.com https://*.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://*.googleadservices.com https://*.google.com https://*.gstatic.com https://*.doubleclick.net https://*.adtrafficquality.google https://fundingchoicesmessages.google.com https://va.vercel-scripts.com${previewScript}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' ${supabaseConnectSources().join(" ")} https://api.coingecko.com https://www.imf.org https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.googletagmanager.com https://*.googlesyndication.com https://*.googleadservices.com https://*.doubleclick.net https://*.google.com https://*.gstatic.com https://*.adtrafficquality.google https://fundingchoicesmessages.google.com https://vitals.vercel-insights.com https://va.vercel-scripts.com${previewConnect}`,
    `frame-src https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.adtrafficquality.google https://fundingchoicesmessages.google.com${previewFrame}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ")
}

const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Content-Security-Policy",
    value: contentSecurityPolicy(),
  },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ['lucide-react', 'recharts'],
  },
  // Keep static JSON snapshots available to serverless API routes on Vercel.
  outputFileTracingIncludes: {
    '/api/faostat': ['./public/data/faostat-food-cpi.json'],
    '/api/imf': [
      './public/data/imf-inflation.json',
      './public/data/imf-gdp-growth.json',
      './public/data/imf-unemployment.json',
      './public/data/imf-ppp-rates.json',
    ],
    '/api/oecd': ['./public/data/oecd-ppp.json', './public/data/oecd-wages.json'],
  },
  images: {
    domains: ['localhost'],
    formats: ['image/webp', 'image/avif'],
    unoptimized: true,
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'],
    } : false,
  },
  redirects: async () => {
    return [
      {
        source: '/housing-affordability-calculator',
        destination: '/mortgage-calculator',
        permanent: true, // 301 redirect
      },
      {
        source: '/terms-of-service',
        destination: '/terms',
        permanent: true, // 308 redirect for search engines
      },
      {
        source: '/privacy-policy',
        destination: '/privacy',
        permanent: true, // 308 redirect for search engines
      },
    ]
  },
  headers: async () => {
    return [
      {
        // HSTS + CSP on every response, including HTML pages
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        source: '/',
        headers: securityHeaders,
      },
      {
        // robots.txt - no cache so bots always get the latest rules
        source: '/robots.txt',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
        ],
      },
      {
        // JSON data files only change on redeploy — cache at the CDN
        source: '/data/:path*.json',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
        ],
      },
      {
        // Static assets - these are content-hashed so long cache is safe
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // API routes - always fresh
        source: '/api/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
        ],
      },
      {
        // Default headers for all other routes - minimal caching for fresh content
        source: '/((?!data|_next/static|api).*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
        ],
      },
    ]
  },
}

export default nextConfig
