// app/api/push/unsubscribe/route.js
import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const FILE = path.join(process.cwd(), 'data', 'push-subscriptions.json');

export async function POST(request) {
  try {
    const { endpoint } = await request.json();
    if (!endpoint) return NextResponse.json({ erreur: 'Endpoint manquant.' }, { status: 400 });

    let liste = [];
    try {
      liste = JSON.parse((await fs.readFile(FILE, 'utf8')) || '[]');
    } catch (e) {}

    const nouvelle = liste.filter((a) => a.endpoint !== endpoint);
    await fs.writeFile(FILE, JSON.stringify(nouvelle, null, 2));

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('POST /api/push/unsubscribe', e);
    return NextResponse.json({ erreur: 'Erreur serveur.' }, { status: 500 });
  }
}
