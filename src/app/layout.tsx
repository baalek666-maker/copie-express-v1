import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { ThemeProvider } from '@/components/theme-provider';
import { ToastContainer } from '@/components/ui/use-toast';
import { CommandPalette } from '@/components/command-palette';
import { PlausibleAnalytics } from '@/components/analytics';
import { CookieBanner } from '@/components/cookie-banner';
import { TrackClicks } from '@/components/track-clicks';
import { Figtree, Instrument_Serif } from 'next/font/google';
import './globals.css';

// Polices hébergées avec le site (aucune requête vers un service tiers depuis le navigateur).
const fontSans = Figtree({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const fontSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-serif', display: 'swap' });
const fontVars = `${fontSans.variable} ${fontSerif.variable}`;

export const metadata: Metadata = {
  metadataBase: new URL('https://copie-express-v1.vercel.app'),
  title: {
    default: 'Copie Express — Redeviens un prof. Pas une machine à cliquer.',
    template: '%s · Copie Express',
  },
  description: 'Brevet blanc, bac blanc, contrôles : 90 copies en 30 secondes. Photographie depuis ton canapé, export CSV SACoche & Pronote. RGPD + données Europe.',
  keywords: ['correction copies', 'prof', 'brevet blanc', 'bac blanc', 'SACoche', 'Pronote', 'correction copies rapide', 'gain de temps prof'],
  authors: [{ name: 'Copie Express' }],
  creator: 'Copie Express',
  publisher: 'Copie Express',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    url: 'https://copie-express-v1.vercel.app',
    siteName: 'Copie Express',
    title: 'Copie Express — Redeviens un prof. Pas une machine à cliquer.',
    description: 'Brevet blanc, bac blanc, contrôles : 90 copies corrigées en 30 secondes. Tu valides, tu fermes l\'ordi.',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Copie Express',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Copie Express — 90 copies en 30 secondes.',
    description: 'Pour les profs qui ont mieux à faire.',
    images: ['/twitter-image'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/favicon.svg',
  },
};

// Script en ligne, volontairement minuscule : il ne fait que poser le thème avant le premier affichage.
const THEME_INIT = `(function(){var t=null;try{t=localStorage.getItem('theme')}catch(e){}if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.classList.toggle('dark',t==='dark');var m=document.querySelector('meta[name="color-scheme"]');if(m)m.content=t})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning className={fontVars}>
      <head>
        {/* Thème posé avant le premier affichage (sinon la page claire s'affiche un instant en mode sombre).
            Même règle que ThemeProvider : choix enregistré, sinon réglage du système. */}
        <meta name="color-scheme" content="light" suppressHydrationWarning />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
        {/* Sans JavaScript, les blocs qui apparaissent au défilement restent visibles. */}
        <noscript>
          <style>{'.reveal-rise{opacity:1!important;transform:none!important}'}</style>
        </noscript>
      </head>
      <body>
        <ThemeProvider>
          <ToastContainer>
            <CommandPalette />
            {children}
            <Toaster
              position="bottom-right"
              richColors
              closeButton
              toastOptions={{
                style: { fontFamily: 'inherit' },
              }}
            />
            <CookieBanner />
          </ToastContainer>
          <PlausibleAnalytics />
          <TrackClicks />
        </ThemeProvider>
      </body>
    </html>
  );
}
