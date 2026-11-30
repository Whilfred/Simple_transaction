'use client';

import { useState } from 'react';

export default function TestPush() {
  const [secret, setSecret] = useState('');
  const [userId, setUserId] = useState(''); // UUID du client
  const [titre, setTitre] = useState('ExCrypt 🚀');
  const [message, setMessage] = useState('Votre commande a été validée !');
  const [resultat, setResultat] = useState('');

  const envoyer = async (e) => {
    e.preventDefault();
    setResultat('Envoi en cours...');
    try {
      const res = await fetch('/api/push/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-secret': secret
        },
        body: JSON.stringify({ title: titre, body: message, url: '/dashboard', userId })
      });
      const data = await res.json();
      setResultat(JSON.stringify(data, null, 2));
    } catch (err) {
      setResultat('Erreur : ' + err.message);
    }
  };

  return (
    <div style={{ padding: '40px', fontFamily: 'sans-serif', maxWidth: '500px', margin: '0 auto' }}>
      <h2>Test Notification Ciblée</h2>
      <form onSubmit={envoyer} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <input type="password" placeholder="ADMIN_SECRET" value={secret} onChange={e => setSecret(e.target.value)} required style={{ padding: '10px' }} />
        {/* 🔥 CHAMP MODIFIÉ ICI : type="text" pour accepter l'UUID */}
        <input type="text" placeholder="ID du Client (UUID)" value={userId} onChange={e => setUserId(e.target.value)} required style={{ padding: '10px' }} />
        <input type="text" placeholder="Titre" value={titre} onChange={e => setTitre(e.target.value)} style={{ padding: '10px' }} />
        <textarea placeholder="Message" value={message} onChange={e => setMessage(e.target.value)} style={{ padding: '10px', minHeight: '80px' }} />
        <button type="submit" style={{ padding: '12px', backgroundColor: '#16cb62', color: 'white', border: 'none', fontWeight: 'bold' }}>Envoyer au client</button>
      </form>
      {resultat && <pre style={{ marginTop: '20px', padding: '10px', backgroundColor: '#f5f5f5' }}>{resultat}</pre>}
    </div>
  );
}
