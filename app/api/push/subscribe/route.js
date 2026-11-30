import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { lireSessionUser, USER_COOKIE } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    // 1. Identifier l'utilisateur connecté via son cookie
    const cookie = cookies().get(USER_COOKIE)?.value;
    const userId = lireSessionUser(cookie);

    if (!userId) {
      return NextResponse.json({ erreur: 'Non connecté.' }, { status: 401 });
    }

    // 2. Récupérer l'abonnement envoyé par le navigateur
    const body = await request.json();
    if (!body || !body.endpoint || !body.keys || !body.keys.p256dh || !body.keys.auth) {
      return NextResponse.json({ erreur: 'Abonnement invalide.' }, { status: 400 });
    }

    // 3. Insérer ou mettre à jour dans la base de données
    await query(
      `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (endpoint) DO UPDATE 
       SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`,
      [userId, body.endpoint, body.keys.p256dh, body.keys.auth]
    );

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('POST /api/push/subscribe', e);
    return NextResponse.json({ erreur: 'Erreur serveur.' }, { status: 500 });
  }
}
