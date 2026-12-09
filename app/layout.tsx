import { publicAsset } from '@/lib/public-asset'
import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Anton, IBM_Plex_Sans_KR } from 'next/font/google'
import './globals.css'

const anton = Anton({ subsets: ['latin'], weight: '400', variable: '--font-anton' })
const plexKr = IBM_Plex_Sans_KR({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-plex-kr',
})

export const metadata: Metadata = {
  title: 'LUMEN & SOLAR — 모두가 보고 있다',
  description: '아이돌 심리 미스터리 어드벤처 LUMEN & SOLAR. EVERYONE IS WATCHING.',
  generator: 'v0.app',
  icons: {
    icon: [
      { url: publicAsset('/icon-light-32x32.png'), media: '(prefers-color-scheme: light)' },
      { url: publicAsset('/icon-dark-32x32.png'), media: '(prefers-color-scheme: dark)' },
      { url: publicAsset('/icon.svg'), type: 'image/svg+xml' },
    ],
    apple: publicAsset('/apple-icon.png'),
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  viewportFit: 'cover',
  themeColor: '#0d0a12',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ko" className={`${anton.variable} ${plexKr.variable} bg-background`}>
      <body className="font-sans antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_GITHUB_PAGES !== 'true' && <Analytics />}
      </body>
    </html>
  )
}
