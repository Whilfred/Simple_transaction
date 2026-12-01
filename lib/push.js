// lib/push.js
import * as webpush from 'web-push';
import { query } from '@/lib/db';

// Initialisation (à faire une seule fois)
webpush.setVapidDetails(
  process.env.VAPID_SUBJECT || 'mailto:contact@excrypt.com',
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

/**
 * Envoie une notification push à un utilisateur spécifique.
 * @param {string} userId - L'UUID de l'utilisateur.
 * @param {object} payload - { title, body, url, tag }
 */
export async function envoyerNotification(userId, payload) {
  try {
    const { rows: abonnementsBruts } = await query(
      'SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1',
      [userId]
    );

    // 🔥 PROTECTION : En production (Vercel), on ignore les abonnements de test locaux
    const abonnements = abonnementsBruts.filter((abo) => {
      if (process.env.VERCEL) {
        return !abo.endpoint.includes('localhost') && !abo.endpoint.includes('127.0.0.1');
      }
      return true; 
    });

    if (abonnements.length === 0) {
      console.log(`[Push] Aucun abonnement valide pour ${userId}`);
      return { envoyes: 0 };
    }

    const data = JSON.stringify({
      title: payload.title,
      body: payload.body || '',
      url: payload.url || '/',
      tag: payload.tag || 'excrypt-notif',
    });

    const resultats = await Promise.allSettled(
      abonnements.map((abo) =>
        webpush.sendNotification(
          { endpoint: abo.endpoint, keys: { p256dh: abo.p256dh, auth: abo.auth } },
          data
        )
      )
    );

    const endpointsMorts = [];
    resultats.forEach((res, i) => {
      if (res.status === 'rejected' && (res.reason.statusCode === 410 || res.reason.statusCode === 404)) {
        endpointsMorts.push(abonnements[i].endpoint);
      }
    });

    if (endpointsMorts.length > 0) {
      await query('DELETE FROM push_subscriptions WHERE endpoint = ANY($1)', [endpointsMorts]);
    }

    const envoyes = resultats.filter((r) => r.status === 'fulfilled').length;
    return { envoyes };
  } catch (e) {
    console.error('[Push] Erreur :', e);
    return { envoyes: 0, erreur: e.message };
  }
}
