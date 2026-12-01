'use client'; // 🔥 On ajoute ça car on va utiliser useEffect

import 'flag-icons/css/flag-icons.min.css';
import './globals.css';
import Shell from '@/components/Shell';
import { SITE } from '@/lib/config';
import { useEffect } from 'react';

// On garde les métadonnées (mais on ne peut pas les exporter si le fichier est 'use client')
// On va donc les gérer autrement, ou on les enlève temporairement pour la PWA
// Pour faire simple, on va mettre l'enregistrement du Service Worker dans un useEffect

export default function RootLayout({ children }) {
  useEffect(() => {
    // 🔥 Enregistrement du Service Worker pour la PWA
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => console.log('SW PWA enregistré :', reg.scope))
        .catch((err) => console.error('SW PWA erreur :', err));
    }
  }, []);

  return (
    <html lang="fr">
      <head>
        {/* 🔥 Liens PWA directement dans le head */}
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#16cb62" />
        <link rel="icon" href="/icon-192.png" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content={SITE.nom} />
        <title>{`${SITE.nom} — Achetez et vendez vos cryptos`}</title>
        <meta name="description" content="Achat et vente d'USDT simplement, en FCFA." />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
