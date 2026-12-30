import type React from "react"
import type { Metadata, Viewport } from "next"
import { Hanken_Grotesk, Caveat, Darker_Grotesque } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import { Providers } from "@/components/providers"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"

const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken", display: "swap" })
const darker = Darker_Grotesque({ subsets: ["latin"], weight: ["700", "800", "900"], variable: "--font-darker", display: "swap" })
const caveat = Caveat({ subsets: ["latin"], weight: ["600"], variable: "--font-caveat", display: "swap", preload: false })
const fonts = `${hanken.variable} ${darker.variable} ${caveat.variable}`

// Separate viewport export for themeColor (Next.js 14+)
export const viewport: Viewport = {
  themeColor: "#f6c650",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
}

export const metadata: Metadata = {
  metadataBase: new URL("https://partners.zeroupinitiative.org"),
  title: "ZeroUp Partners | Stand behind a classroom",
  description: "Good ideas for African schools stall for want of someone behind them. Partner with ZeroUp in three short steps, with no account.",
  keywords: "partners, contributions, impact tracking, social change, ZeroUp Initiative, Bridge AI, community",
  authors: [{ name: "ZeroUp Initiative" }],
  creator: "ZeroUp Initiative",
  publisher: "ZeroUp Initiative",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ZeroUp Partners",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    title: "Stand behind a classroom",
    description: "Partner with ZeroUp in three short steps, with no account.",
    url: "https://partners.zeroupinitiative.org",
    siteName: "ZeroUp Partners",
    images: ["/images/site/poster.jpg"],
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Stand behind a classroom",
    description: "Partner with ZeroUp in three short steps, with no account.",
    creator: "@ZeroUpInitiative",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${fonts} antialiased`}>
      <head>
        {/* The live build wraps function names in __name, which the theme's inline script needs too. */}
        <script dangerouslySetInnerHTML={{ __html: 'globalThis.__name=globalThis.__name||function(f){return f}' }} />
        <link rel="apple-touch-icon" sizes="180x180" href="/images/icon-192x192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="ZeroUp Partners" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="msapplication-TileColor" content="#f6c650" />
        <meta name="msapplication-tap-highlight" content="no" />
      </head>
      <body className={`font-sans ${fonts} antialiased`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange={false}>
          <Providers>
            <Suspense fallback={<div>Loading...</div>}>{children}</Suspense>
          </Providers>
        </ThemeProvider>
        <Analytics />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(
                    function(registration) {
                      console.log('ServiceWorker registration successful');
                    },
                    function(err) {
                      console.log('ServiceWorker registration failed: ', err);
                    }
                  );
                });
              }
            `,
          }}
        />
      </body>
    </html>
  )
}
