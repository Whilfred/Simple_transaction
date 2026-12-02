'use client';

import { useEffect } from 'react';

export default function AdminManifest() {
  useEffect(() => {
    // On crée le lien vers le manifest admin
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = '/manifest-admin.json';
    
    // On ajoute un ID pour pouvoir le retirer proprement
    link.id = 'admin-manifest-link';
    
    // On supprime l'ancien manifest s'il existe (celui du client)
    const existing = document.querySelector('link[rel="manifest"]');
    if (existing && existing.id !== 'admin-manifest-link') {
      existing.remove();
    }

    document.head.appendChild(link);

    // Nettoyage quand on quitte la page admin
    return () => {
      const l = document.getElementById('admin-manifest-link');
      if (l) l.remove();
    };
  }, []);

  return null;
}
