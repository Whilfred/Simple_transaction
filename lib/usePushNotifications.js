'use client';

import { useState, useEffect, useCallback } from 'react';

const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

// Convertit la clé publique VAPID (base64url) en Uint8Array, requis par pushManager.subscribe
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; ++i) output[i] = raw.charCodeAt(i);
  return output;
}

export function usePushNotifications() {
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState('default'); // 'default' | 'granted' | 'denied'
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Détection du support + état initial
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const ok =
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window;
    setSupported(ok);
    if (ok) setPermission(Notification.permission);
  }, []);

  // Enregistre le SW (à appeler une fois au montage d'une page)
  const registerSW = useCallback(async () => {
    if (!supported) return null;
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      return reg;
    } catch (e) {
      console.error('SW register error:', e);
      setError("Impossible d'activer le service worker.");
      return null;
    }
  }, [supported]);

  // Demande la permission + abonne + envoie au serveur
  const subscribe = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      if (!supported) throw new Error('Notifications non supportées par ce navigateur.');

      // 1. Permission (doit être déclenchée par un clic utilisateur)
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== 'granted') {
        setError('Permission refusée.');
        return false;
      }

      // 2. Enregistrer le SW si pas déjà fait
      let reg = await navigator.serviceWorker.getRegistration('/');
      if (!reg) reg = await registerSW();
      if (!reg) throw new Error('Service worker indisponible.');

      // 3. S'abonner
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC),
        });
      }

      // 4. Envoyer au serveur
      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sub),
      });
      if (!res.ok) throw new Error("Échec de l'enregistrement côté serveur.");

      setSubscribed(true);
      return true;
    } catch (e) {
      console.error(e);
      setError(e.message || "Erreur lors de l'activation.");
      return false;
    } finally {
      setLoading(false);
    }
  }, [supported, registerSW]);

  // Désabonnement (bonus)
  const unsubscribe = useCallback(async () => {
    setLoading(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = reg && (await reg.pushManager.getSubscription());
      if (sub) {
        await fetch('/api/push/unsubscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setSubscribed(false);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  return { supported, permission, subscribed, loading, error, subscribe, unsubscribe, registerSW };
}
