import { NextResponse } from 'next/server';
import * as webpush from 'web-push';
import { query } from '@/lib/db';

// Initialisation de web-push
webpush.setVapidDetails(
  process.env.VAPID_SUBJECT || 'mailto:contact@excrypt.com',
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    // 1. Vérifier que c'est bien l'admin
    const secret = request.headers.get('x-admin-secret');
    if (secret !== process.env.ADMIN_SECRET) {
      return NextResponse.json({ erreur: 'Non autorisé.' }, { status: 401 });
    }

    // 2. Récupérer les infos (title, body, userId)
    const { title, body, url, tag, userId } = await request.json();
    if (!title) return NextResponse.json({ erreur: 'Titre requis.' }, { status: 400 });
    if (!userId) return NextResponse.json({ erreur: 'userId requis.' }, { status: 400 });

    // 3. Chercher les abonnements de CET utilisateur
    const { rows: abonnements } = await query(
      'SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1',
      [userId]
    );

    if (abonnements.length === 0) {
      return NextResponse.json({ ok: true, envoyes: 0, message: "L'utilisateur n'a pas activé les notifications." });
    }

    const payload = JSON.stringify({
      title,
      body: body || '',
      url: url || '/',
      tag: tag || 'excrypt-notif',
    });

    // 4. Envoyer la notification
    const resultats = await Promise.allSettled(
      abonnements.map((abo) =>
        webpush.sendNotification(
          { endpoint: abo.endpoint, keys: { p256dh: abo.p256dh, auth: abo.auth } },
          payload
        )
      )
    );

    // 5. Nettoyage des abonnements expirés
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
    return NextResponse.json({ ok: true, envoyes, total: abonnements.length });
    
  } catch (e) {
    console.error('POST /api/push/send', e);
    return NextResponse.json({ erreur: 'Erreur serveur.' }, { status: 500 });
  }
}
