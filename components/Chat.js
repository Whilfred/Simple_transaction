'use client';

import { useState, useEffect, useLayoutEffect, useRef } from 'react';

// Hauteur de ta barre du bas (Accueil / Opérations / Messages).
// null = détection automatique. Si ça laisse encore un vide ou chevauche, mets la valeur en px (ex: 64).
const NAV_BAS_MANUEL = null;

const css = {
  conteneur: {
    position: 'fixed',
    left: 0,
    right: 0,
    margin: '0 auto',
    width: '100%',
    maxWidth: '800px',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#efeae2',
    overflow: 'hidden',
    zIndex: 1,
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  },
  entete: {
    padding: '12px 16px',
    backgroundColor: '#f0f2f5',
    borderBottom: '1px solid #d1d7db',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flexShrink: 0,
    zIndex: 10,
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
    fontWeight: 'bold',
    flexShrink: 0,
  },
  enteteTitre: { margin: 0, fontSize: '16px', fontWeight: '600', color: '#111b21' },
  enteteStatut: { margin: '2px 0 0 0', fontSize: '12px', color: '#667781' },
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
    backgroundColor: '#e1f3fb',
    color: '#54656f',
    fontSize: '12px',
    padding: '4px 12px',
    borderRadius: '8px',
    fontWeight: '500',
    textTransform: 'capitalize',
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
  zoneSaisie: {
    flexShrink: 0,
    padding: '8px 10px',
    backgroundColor: '#f0f2f5',
    borderTop: '1px solid #d1d7db',
  },
  pilule: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: '26px',
    padding: '4px 4px 4px 16px',
  },
  input: {
    flex: 1,
    minWidth: 0,
    border: 'none',
    outline: 'none',
    background: 'transparent',
    fontSize: '16px',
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

// Mesure la hauteur de la barre fixe collée en bas de l'écran (hors chat)
function mesurerNavBas(chatEl) {
  if (NAV_BAS_MANUEL !== null) return NAV_BAS_MANUEL;
  const h = window.innerHeight;
  const w = window.innerWidth;
  let hauteur = 0;
  document.body.querySelectorAll('*').forEach((el) => {
    if (chatEl && (chatEl === el || chatEl.contains(el))) return;
    const style = window.getComputedStyle(el);
    if (style.position !== 'fixed' && style.position !== 'sticky') return;
    const r = el.getBoundingClientRect();
    if (
      r.height >= 30 &&
      r.height <= 200 &&
      r.width >= w * 0.5 &&
      r.top > h / 2 &&
      r.bottom >= h - 2
    ) {
      hauteur = Math.max(hauteur, r.height);
    }
  });
  return hauteur;
}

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
          style={{ color: '#007bff', textDecoration: 'underline', wordBreak: 'break-all' }}
        >
          {partie}
        </a>
      );
    }
    return <span key={index}>{partie}</span>;
  });
}

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [nouveauMessage, setNouveauMessage] = useState('');
  const [chargement, setChargement] = useState(true);
  const [boite, setBoite] = useState(null); // { top, height }
  const repereRef = useRef(null);
  const conteneurRef = useRef(null);
  const zoneMessagesRef = useRef(null);
  const topRef = useRef(null);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Place le chat entre le header du site et la barre du bas, sans aucun vide
  useLayoutEffect(() => {
    if (repereRef.current && topRef.current === null) {
      topRef.current = Math.max(0, repereRef.current.getBoundingClientRect().top);
    }

    const calculer = () => {
      const top = topRef.current ?? 0;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const clavierOuvert = window.innerHeight - vh > 120;
      const navBas = clavierOuvert ? 0 : mesurerNavBas(conteneurRef.current);
      setBoite({ top, height: Math.max(240, vh - top - navBas) });
      window.scrollTo(0, 0);
    };

    calculer();
    const t = setTimeout(calculer, 300); // re-mesure une fois le layout complètement rendu
    window.addEventListener('resize', calculer);
    window.visualViewport?.addEventListener('resize', calculer);
    return () => {
      clearTimeout(t);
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

  useEffect(() => {
    if (!chargement && zoneMessagesRef.current) {
      zoneMessagesRef.current.scrollTo({
        top: zoneMessagesRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, chargement, boite?.height]);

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
    <>
      {/* Repère invisible : mesure où commence le contenu sous le header du site */}
      <div ref={repereRef} style={{ height: 0 }} />

      <div
        ref={conteneurRef}
        style={{
          ...css.conteneur,
          top: boite ? `${boite.top}px` : 0,
          height: boite ? `${boite.height}px` : 'calc(100dvh - 120px)',
          visibility: boite ? 'visible' : 'hidden',
        }}
      >
        <div style={css.entete}>
          <div style={css.avatar}>S</div>
          <div>
            <h3 style={css.enteteTitre}>Support ExCrypt</h3>
            <p style={css.enteteStatut}>En ligne</p>
          </div>
        </div>

        <div ref={zoneMessagesRef} style={css.zoneMessages}>
          {chargement ? (
            <p style={{ textAlign: 'center', color: '#888', marginTop: '20px' }}>
              Chargement de la discussion...
            </p>
          ) : messages.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#888', marginTop: '20px' }}>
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
    </>
  );
}
