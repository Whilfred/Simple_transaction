'use client';

import { usePushNotifications } from '@/lib/usePushNotifications';

export default function BoutonNotifications() {
  const { supported, permission, subscribed, loading, error, subscribe, unsubscribe } = usePushNotifications();

  if (!supported) {
    return <p style={{ color: 'orange' }}>⚠️ Les notifications push ne sont pas supportées par ce navigateur.</p>;
  }

  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px', maxWidth: '400px', margin: '20px auto' }}>
      <h3>🔔 Notifications Push</h3>
      
      {permission === 'denied' && (
        <p style={{ color: 'red' }}>
          Vous avez bloqué les notifications. Autorisez-les dans les paramètres de votre navigateur (icône cadenas à gauche de l'URL).
        </p>
      )}

      {error && <p style={{ color: 'red' }}>{error}</p>}

      {!subscribed ? (
        <button 
          onClick={subscribe} 
          disabled={loading || permission === 'denied'}
          style={{ padding: '10px 20px', backgroundColor: '#16cb62', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          {loading ? 'Activation...' : 'Activer les notifications'}
        </button>
      ) : (
        <div>
          <p style={{ color: 'green', fontWeight: 'bold' }}>✅ Notifications activées !</p>
          <button 
            onClick={unsubscribe} 
            disabled={loading}
            style={{ padding: '8px 16px', backgroundColor: '#dc2626', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '12px' }}
          >
            Désactiver
          </button>
        </div>
      )}
    </div>
  );
}
