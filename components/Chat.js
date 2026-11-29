'use client';

import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

const css = {
  // Plein écran fixe : plus aucun espace possible autour
  racine: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    display: 'flex',
    justifyContent: 'center',
    backgroundColor: '#d9d4cc',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  },
  conteneur: {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    maxWidth: '800px',
    height: '100%',
    backgroundColor: '#efeae2',
    boxShadow: '0 0 24px rgba(0,0,0,0.08)',
    overflow: 'hidden',
  },

  // En-tête
  entete: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 12px',
    backgroundColor: '#008069',
    color: 'white',
    flexShrink: 0,
  },
  boutonRetour: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    border: 'none',
    background: 'transparent',
    color: 'white',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatar: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: '#25D366',
    color: 'white',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    fontSize: '18px',
    fontWeight: '700',
    flexShrink: 0,
  },
  enteteTitre: { margin: 0, fontSize: '16px', fontWeight: '600', lineHeight: 1.2 },
  enteteStatut: { margin: '2px 0 0 0', fontSize: '12px', opacity: 0.85 },

  // Messages
  zoneMessages: {
    flex: 1,
    minHeight: 0,
    padding: '12px 14px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    WebkitOverflowScrolling: 'touch',
    overscrollBehavior: 'contain',
  },
  separateurDate: { display: 'flex', justifyContent: 'center', margin: '10px 0 6px' },
  badgeDate: {
    backgroundColor: '#ffffffd9',
    color: '#54656f',
    fontSize: '12px',
    padding: '5px 12px',
    borderRadius: '8px',
    fontWeight: '500',
    textTransform: 'capitalize',
    boxShadow: '0 1px 1px rgba(0,0,0,0.08)',
  },
  ligne: (isUser) => ({
    display: 'flex',
    justifyContent: isUser ? 'flex-end' : 'flex-start',
  }),
  bulle: (isUser) => ({
    maxWidth: '82%',
    backgroundColor: isUser ? '#d9fdd3' : '#ffffff',
    color: '#111b21',
    padding: '7px 10px 5px 10px',
    borderRadius: '10px',
    borderTopRightRadius: isUser ? '2px' : '10px',
    borderTopLeftRadius: isUser ? '10px' : '2px',
    boxShadow: '0 1px 1px rgba(0,0,0,0.12)',
    fontSize: '15px',
    lineHeight: '1.4',
    wordBreak: 'break-word',
    whiteSpace: 'pre-wrap',
  }),
  heure: {
    fontSize: '11px',
    color: '#667781',
    textAlign: 'right',
    marginTop: '2px',
    marginLeft: '12px',
  },

  // Zone de saisie : une seule barre, l'input et le bouton sont DANS la même pilule
  zoneSaisie: {
    flexShrink: 0,
    padding: '8px 10px',
    paddingBottom: 'calc(8px + env(safe-area-inset-bottom, 0px))',
    backgroundColor: '#f0f2f5',
  },
  pilule: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: '26px',
    padding: '4px 4px 4px 16px',
    boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
  },
  input: {
    flex: 1,
    minWidth: 0,
    border: 'none',
    outline: 'none',
    background: 'transparent',
    fontSize: '16px', // évite le zoom automatique sur iPhone
    padding: '10px 8px 10px 0',
    color: '#111b21',
  },
  boutonEnvoyer: (actif) => ({
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: actif ? '#00a884' : '#c5ccd0',
    color: 'white',
    border: 'none',
    cursor: actif ? 'pointer' : 'default',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
    transition: 'background-color 0.15s',
  }),
};

// Rend les liens cliquables
function renderTexteAvecLiens(texte) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parties = String(texte).split(urlRegex);

  return parties.map((partie, index) => {
    if (/^https?:\/\//.test(partie)) {
      return (
        <a
          key={index}
          href={partie}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#027eb5', textDecoration: 'underline', wordBreak: 'break-all' }}
        >
          {partie}
        </a>
      );
    }
    return <span key={index}>{partie}</span>;
  });
}

export default function Chat() {
  const router = useRouter();
  const [messages, setMessages] = useState([]);
  const [nouveauMessage, setNouveauMessage] = useState('');
  const [chargement, setChargement] = useState(true);
  const [hauteur, setHauteur] = useState(null);
  const zoneMessagesRef = useRef(null);

  // Bloque le scroll de la page derrière le chat
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Hauteur = hauteur réelle visible (s'adapte au clavier sur mobile)
  useLayoutEffect(() => {
    const calculer = () => {
      setHauteur(window.visualViewport?.height ?? window.innerHeight);
      window.scrollTo(0, 0);
    };
    calculer();
    window.addEventListener('resize', calculer);
    window.visualViewport?.addEventListener('resize', calculer);
    return () => {
      window.removeEventListener('resize', calculer);
      window.visualViewport?.removeEventListener('resize', calculer);
    };
  }, []);

  const chargerMessages = async () => {
    try {
      const res = await fetch('/api/messages');
      const data = await res.json();
      if (data.messages) {
        setMessages(data.messages);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setChargement(false);
    }
  };

  useEffect(() => {
    chargerMessages();
    const interval = setInterval(chargerMessages, 5000);
    return () => clearInterval(interval);
  }, []);

  // Descend en bas de la conversation (sans faire défiler la page)
  useEffect(() => {
    if (!chargement && zoneMessagesRef.current) {
      zoneMessagesRef.current.scrollTo({
        top: zoneMessagesRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, chargement, hauteur]);

  const envoyerMessage = async (e) => {
    e.preventDefault();
    if (!nouveauMessage.trim()) return;

    const contenu = nouveauMessage;
    setNouveauMessage('');

    setMessages((prev) => [
      ...prev,
      { id: Date.now(), expediteur: 'user', contenu, created_at: new Date().toISOString() },
    ]);

    try {
      await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contenu }),
      });
      chargerMessages();
    } catch (error) {
      console.error(error);
    }
  };

  const formatDateSeparator = (dateStr) => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return "Aujourd'hui";
    if (date.toDateString() === yesterday.toDateString()) return 'Hier';

    return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  const actif = nouveauMessage.trim().length > 0;
  let dernierJour = null;

  return (
    <div style={{ ...css.racine, height: hauteur ? `${hauteur}px` : '100dvh' }}>
      <div style={css.conteneur}>
        {/* En-tête */}
        <div style={css.entete}>
          <button
            type="button"
            style={css.boutonRetour}
            onClick={() => router.back()}
            aria-label="Retour"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
          </button>
          <div style={css.avatar}>S</div>
          <div>
            <h3 style={css.enteteTitre}>Support ExCrypt</h3>
            <p style={css.enteteStatut}>En ligne</p>
          </div>
        </div>

        {/* Messages */}
        <div ref={zoneMessagesRef} style={css.zoneMessages}>
          {chargement ? (
            <p style={{ textAlign: 'center', color: '#667781', marginTop: '24px' }}>
              Chargement de la discussion...
            </p>
          ) : messages.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#667781', marginTop: '24px' }}>
              Aucun message. Écrivez-nous pour commencer !
            </p>
          ) : (
            messages.map((msg) => {
              const isUser = msg.expediteur === 'user';
              const jourDuMessage = new Date(msg.created_at).toDateString();
              const afficherSeparateur = jourDuMessage !== dernierJour;
              dernierJour = jourDuMessage;

              return (
                <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {afficherSeparateur && (
                    <div style={css.separateurDate}>
                      <span style={css.badgeDate}>{formatDateSeparator(msg.created_at)}</span>
                    </div>
                  )}

                  <div style={css.ligne(isUser)}>
                    <div style={css.bulle(isUser)}>
                      {renderTexteAvecLiens(msg.contenu)}
                      <div style={css.heure}>
                        {new Date(msg.created_at).toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Saisie : input + bouton dans la même pilule */}
        <form onSubmit={envoyerMessage} style={css.zoneSaisie}>
          <div style={css.pilule}>
            <input
              type="text"
              value={nouveauMessage}
              onChange={(e) => setNouveauMessage(e.target.value)}
              placeholder="Tapez un message"
              style={css.input}
              autoComplete="off"
            />
            <button type="submit" disabled={!actif} style={css.boutonEnvoyer(actif)} aria-label="Envoyer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
