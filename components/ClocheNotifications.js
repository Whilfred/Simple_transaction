'use client';

import { usePushNotifications } from '@/lib/usePushNotifications';
import { useState } from 'react';

export default function ClocheNotifications() {
  const { supported, permission, subscribed, loading, subscribe } = usePushNotifications();
  const [afficherAide, setAfficherAide] = useState(false);

  if (!supported) return null; // Si le navigateur ne supporte pas, on n'affiche rien

  const handleClick = async () => {
    if (permission === 'denied') {
      setAfficherAide(true);
      return;
    }
    if (!subscribed) {
      await subscribe();
    }
  };

  // Si c'est déjà activé, on affiche une cloche pleine et verte
  // Sinon, une cloche vide
  return (
    <>
      <button 
        type="button" 
        style={{ 
          display: 'grid', 
          placeItems: 'center', 
          width: '42px', 
          height: '42px', 
          border: '0', 
          borderRadius: '50%', 
          backgroundColor: 'transparent', 
          color: subscribed ? '#16cb62' : 'rgba(255,255,255,0.5)', 
          cursor: 'pointer',
          position: 'relative'
        }} 
        onClick={handleClick}
        aria-label="Notifications"
        disabled={loading}
      >
        <svg viewBox="0 0 24 24" fill={subscribed ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ width: '24px', height: '24px' }}>
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        
        {/* Petit point rouge si pas encore activé */}
        {!subscribed && permission !== 'denied' && (
          <span style={{ position: 'absolute', top: '10px', right: '12px', width: '8px', height: '8px', backgroundColor: '#ef4444', borderRadius: '50%' }}></span>
        )}
      </button>

      {/* Petite alerte si l'utilisateur a bloqué les notifications */}
      {afficherAide && (
        <div style={{ position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)', backgroundColor: '#fff', padding: '15px', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)', zIndex: 9999, maxWidth: '300px', textAlign: 'center', fontSize: '14px' }}>
          <p style={{ margin: '0 0 10px', color: '#0f172a' }}>Vous avez bloqué les notifications. Cliquez sur le <strong>cadenas</strong> à gauche de l'URL pour les autoriser.</p>
          <button onClick={() => setAfficherAide(false)} style={{ padding: '8px 16px', backgroundColor: '#0c1220', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>Compris</button>
        </div>
      )}
    </>
  );
}
