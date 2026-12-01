import 'flag-icons/css/flag-icons.min.css';
import './globals.css';
import Shell from '@/components/Shell';
import EnregistrerPWA from '@/components/EnregistrerPWA';
import { SITE } from '@/lib/config';

export const metadata = {
  title: `${SITE.nom} — Achetez et vendez vos cryptos`,
  description: "Achat et vente d'USDT simplement, en FCFA.",
  manifest: '/manifest.json',
  themeColor: '#16cb62',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: SITE.nom,
  },
  icons: {
    icon: '/icon-192.png',
    apple: '/icon-192.png',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>
        <EnregistrerPWA />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
