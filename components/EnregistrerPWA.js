'use client';

import { useEffect } from 'react';

export default function EnregistrerPWA() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => console.log('SW PWA enregistré :', reg.scope))
      .catch((err) => console.error('SW PWA erreur :', err));
  }, []);

  return null;
}
