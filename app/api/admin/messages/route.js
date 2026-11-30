import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { envoyerNotification } from '@/lib/push'; // 🔥 IMPORT AJOUTÉ

export async function GET() {
  try {
    const res = await query(`
      SELECT 
        c.id as conversation_id, 
        c.user_id,
        c.commande_id, 
        cmd.reference, 
        cmd.type, 
        COALESCE(u.prenom, cmd.prenom, 'Client') as prenom,
        (SELECT contenu FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as dernier_message,
        (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id AND expediteur = 'user' AND lu = false) as non_lus
      FROM conversations c
      LEFT JOIN commandes cmd ON c.commande_id = cmd.id
      LEFT JOIN users u ON c.user_id = u.id
      ORDER BY c.updated_at DESC
    `);

    return NextResponse.json({ conversations: res.rows });
  } catch (error) {
    console.error('Erreur API Admin GET:', error);
    return NextResponse.json({ erreur: 'Erreur serveur' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { conversationId, contenu } = await request.json();

    if (!conversationId || !contenu) {
      return NextResponse.json({ erreur: 'Données manquantes' }, { status: 400 });
    }

    // 1. Insérer le message
    const newMessage = await query(
      'INSERT INTO messages (conversation_id, expediteur, contenu) VALUES ($1, $2, $3) RETURNING *',
      [conversationId, 'admin', contenu]
    );

    // 2. Mettre à jour la date de la conversation
    await query('UPDATE conversations SET updated_at = now() WHERE id = $1', [conversationId]);

    // 🔥 NOUVEAU : Récupérer l'utilisateur lié à cette conversation et lui envoyer une notif
    const convRes = await query(
      'SELECT user_id FROM conversations WHERE id = $1',
      [conversationId]
    );

    if (convRes.rows.length > 0 && convRes.rows[0].user_id) {
      const userId = convRes.rows[0].user_id;
      
      // On coupe le message s'il est trop long pour la notification
      const extrait = contenu.length > 60 ? contenu.substring(0, 60) + '...' : contenu;

      await envoyerNotification(userId, {
        title: 'Nouveau message du support 💬',
        body: extrait,
        url: '/messages', // Lien vers la page de chat du client
        tag: 'message-admin',
      });
    }

    return NextResponse.json({ message: newMessage.rows[0] });
  } catch (error) {
    console.error('Erreur API Admin POST:', error);
    return NextResponse.json({ erreur: 'Erreur serveur' }, { status: 500 });
  }
}
