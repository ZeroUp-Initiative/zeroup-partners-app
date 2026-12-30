import { withSentryConfig } from "@sentry/nextjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      '@radix-ui/react-icons',
      'recharts',
      'framer-motion',
      'firebase',
      'firebase/firestore',
      'firebase/auth',
      'date-fns',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-tabs',
      '@radix-ui/react-avatar',
      '@radix-ui/react-select',
      '@radix-ui/react-popover',
    ],
  },
  images: {
    formats: ['image/webp', 'image/avif'],
    minimumCacheTTL: 60,
    unoptimized: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  // Pages retired on 30 December 2026. Old links and bookmarks still land somewhere useful.
  async redirects() {
    const to = (destination, ...sources) => sources.map((source) => ({ source, destination, permanent: false }))
    return [
      // The old address still answers Finance (/api). People and search engines are sent to the real one.
      // The front page has its own line: the Cloudflare adapter fails when :path is empty.
      { source: '/', has: [{ type: 'host', value: 'zeroup-partners-app.bridegai.workers.dev' }], destination: 'https://partners.zeroupinitiative.org/', permanent: true },
      { source: '/:path((?!api/|_next/).+)', has: [{ type: 'host', value: 'zeroup-partners-app.bridegai.workers.dev' }], destination: 'https://partners.zeroupinitiative.org/:path', permanent: true },
      // The Cloudflare adapter cannot compile a relative '/?...' destination, so this one is a full address.
      ...to('https://partners.zeroupinitiative.org/?school=1', '/schools', '/dashboard/my-cases'),
      ...to('/', '/bridge-ai', '/resources', '/analytics'),
      ...to('/projects', '/dashboard/my-projects'),
      ...to('/dashboard/transactions', '/contributions'),
      ...to('/community', '/dashboard/recognition'),
      ...to('/admin/cases', '/admin/schools'),
      ...to('/admin', '/admin/proposals', '/admin/organizations'),
      ...to('/dashboard', '/dashboard/organization'),
      ...to('/', '/organization/activate'),
    ]
  },
  async headers() {
    return [
      // Signed-in and one-person pages never belong in search results.
      ...['/admin/:path*', '/dashboard/:path*', '/auth/:path*', '/dreamer/:path*', '/merchant/:path*', '/track', '/badges', '/notifications', '/community', '/dreamers-coin', '/forgot-password', '/verify-email']
        .map((source) => ({ source, headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] })),
      {
        source: '/(.*)',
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
        ],
      },
    ]
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = [...config.externals, 'firebase', 'firebase/firestore'];
    }
    return config;
  },
}

// Sentry configuration options
const sentryWebpackPluginOptions = {
  // For all available options, see:
  // https://github.com/getsentry/sentry-webpack-plugin#options

  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  
  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Automatically annotate React components to show their full name in breadcrumbs and session replay
  reactComponentAnnotation: {
    enabled: true,
  },

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  tunnelRoute: "/monitoring",

  // Hides source maps from generated client bundles
  hideSourceMaps: true,

  // Automatically tree-shake Sentry logger statements to reduce bundle size
  disableLogger: true,
};

// Wrap config with Sentry only if DSN is configured
const config = process.env.NEXT_PUBLIC_SENTRY_DSN
  ? withSentryConfig(nextConfig, sentryWebpackPluginOptions)
  : nextConfig;

export default config
