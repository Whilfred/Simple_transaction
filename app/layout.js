'use client'; // 🔥 Obligatoire pour utiliser usePathname

import 'flag-icons/css/flag-icons.min.css';
import './globals.css';
import Shell from '@/components/Shell';
import { SITE } from '@/lib/config';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function RootLayout({ children }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');

  // On enregistre le Service Worker pour tout le site
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .catch((err) => console.error('SW Erreur:', err));
    }
  }, []);

  return (
    <html lang="fr">
      <head>
        {/* 🔥 Le manifest CLIENT s'affiche uniquement si on n'est PAS dans l'admin */}
        {!isAdmin && <link rel="manifest" href="/manifest.json" />}
        
        <meta name="theme-color" content="#16cb62" />
        <link rel="icon" href="/icon-192.png" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <title>{`${SITE.nom} — Achetez et vendez vos cryptos`}</title>
        <meta name="description" content="Achat et vente d'USDT simplement, en FCFA." />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
