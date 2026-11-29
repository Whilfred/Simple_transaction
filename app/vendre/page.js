'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ChoixCrypto from '@/components/ChoixCrypto';
import ChampTelephone from '@/components/ChampTelephone';
import Etapes from '@/components/Etapes';
import { CRYPTOS, telVide, nomReseau, memoPour } from '@/lib/config';
import { ajouterCommande, lire } from '@/lib/storage';

import '../etapes.css';

// La vente se fait en 3 étapes : crypto, paiement, puis dépôt des cryptos.
const ETAPES = ['Crypto', 'Paiement', 'Dépôt'];
const NB_ETAPES_FORMULAIRE = 2; // les 2 premières sont dans le formulaire
const DERNIERE_FORMULAIRE = NB_ETAPES_FORMULAIRE - 1;

const TEXTES = [
  {
    titre: 'Cryptomonnaie à vendre',
    texte: 'Choisissez la monnaie et son réseau de transfert.',
  },
  {
    titre: 'Recevoir mes FCFA',
    texte:
      'Renseignez le numéro Mobile Money sur lequel vous souhaitez recevoir votre paiement.',
  },
];

// CSS de la page (intégré : pas de fichier séparé)
const CSS = `
.vente-page {
  --vert: #00a884;
  --vert-fonce: #008069;
  --vert-clair: #e7f8f3;
  --encre: #111b21;
  --gris: #667781;
  --bord: #e3e7ea;
  --fond: #f6f7f9;
  --rouge: #d92d20;
  --rouge-clair: #fef3f2;
  --orange-clair: #fff7e6;
  --rayon: 14px;

  /* Hauteur de ta barre Accueil / Opérations / Messages si elle est fixe en bas.
     Mets 0px si elle n'est pas fixe. */
  --nav-bas: 64px;

  width: 100%;
  max-width: 520px;
  margin: 0 auto;
  padding: 8px 16px calc(var(--nav-bas) + 8px);
  box-sizing: border-box;
  color: var(--encre);
  -webkit-tap-highlight-color: transparent;
}

.vente-page *,
.vente-page *::before,
.vente-page *::after {
  box-sizing: border-box;
}

/* En-tête : titre + étapes */
.vente-page .vente-entete {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  width: 100%;
  margin-bottom: 12px;
}

.vente-page .vente-entete h1 {
  margin: 0;
  font-size: 22px;
  line-height: 1.1;
  letter-spacing: -0.02em;
}

/* Le cadre des étapes (composant Etapes) prend toute la largeur */
.vente-page .vente-entete > *:not(h1) {
  align-self: stretch;
  width: 100% !important;
  max-width: none !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  box-sizing: border-box;
}

/* Sur téléphone : le cadre va jusqu'aux bords de l'écran */
@media (max-width: 639px) {
  .vente-page .vente-entete > *:not(h1) {
    width: calc(100% + 32px) !important;
    margin-left: -16px !important;
    margin-right: -16px !important;
    border-radius: 0;
  }
}

/* Panneau d'étape */
.vente-page .vente-formulaire {
  display: flex;
  flex-direction: column;
}

.vente-page .vente-panneau {
  display: flex;
  flex-direction: column;
  gap: 12px;
  animation: vente-entree 0.25s ease-out both;
}

@keyframes vente-entree {
  from { opacity: 0; transform: translateX(12px); }
  to { opacity: 1; transform: none; }
}

.vente-page .vente-bloc-titre { display: block; }

.vente-page .etp-compteur {
  margin: 0 0 1px;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.2;
  color: var(--gris);
}

.vente-page .vente-bloc-titre h2 {
  margin: 0;
  font-size: 18px;
  line-height: 1.2;
  letter-spacing: -0.01em;
  outline: none;
}

.vente-page .vente-bloc-titre p:not(.etp-compteur) {
  margin: 2px 0 0;
  font-size: 13.5px;
  line-height: 1.3;
  color: var(--gris);
}

/* Puce crypto */
.vente-page .etp-puce {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px 6px 8px;
  border-radius: 999px;
  background: var(--fond);
  font-size: 13.5px;
  font-weight: 600;
}

/* Champs */
.vente-page input[type='text'],
.vente-page input[type='number'],
.vente-page input[type='tel'],
.vente-page input:not([type]),
.vente-page select {
  width: 100%;
  min-height: 48px;
  padding: 0 14px;
  border: 1.5px solid var(--bord);
  border-radius: 12px;
  background: #fff;
  color: var(--encre);
  font-size: 16px;
  font-family: inherit;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
  -webkit-appearance: none;
  appearance: none;
}

.vente-page input:focus,
.vente-page select:focus {
  border-color: var(--vert);
  box-shadow: 0 0 0 3px rgba(0, 168, 132, 0.15);
}

/* Bandeaux */
.vente-page .etp-info,
.vente-page .vente-avertissement,
.vente-page .vente-info-paiement {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  font-size: 12.5px;
  line-height: 1.35;
}

.vente-page .etp-info,
.vente-page .vente-info-paiement {
  background: var(--vert-clair);
  color: #0b4a3b;
}

.vente-page .vente-avertissement {
  background: var(--orange-clair);
  color: #7a4b00;
}

.vente-page .etp-info p,
.vente-page .vente-avertissement p,
.vente-page .vente-info-paiement p { margin: 0; }

.vente-page .etp-info > span,
.vente-page .vente-avertissement > span,
.vente-page .vente-info-paiement > span {
  flex-shrink: 0;
  font-weight: 700;
}

/* Erreur */
.vente-page .vente-erreur {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 10px 0 0;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--rouge-clair);
  color: var(--rouge);
  font-size: 13.5px;
  line-height: 1.3;
  font-weight: 500;
}

/* Barre d'actions collée en bas */
.vente-page .vente-pied-formulaire {
  position: sticky;
  bottom: calc(var(--nav-bas) + env(safe-area-inset-bottom, 0px));
  z-index: 20;
  margin: 12px -16px 0;
  padding: 10px 16px;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-top: 1px solid var(--bord);
}

.vente-page .etp-actions {
  display: flex;
  gap: 8px;
}

.vente-page .vente-conditions {
  margin: 8px 0 0;
  text-align: center;
  font-size: 12px;
  line-height: 1.2;
  color: var(--gris);
}

/* Boutons */
.vente-page .bouton {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 50px;
  padding: 0 18px;
  border: 1.5px solid var(--bord);
  border-radius: 14px;
  background: #fff;
  color: var(--encre);
  font-size: 16px;
  font-weight: 700;
  font-family: inherit;
  text-decoration: none;
  cursor: pointer;
  transition: transform 0.12s, opacity 0.15s;
}

.vente-page .bouton:active { transform: scale(0.97); }

.vente-page .bouton.plein {
  border: none;
  background: linear-gradient(135deg, #25d366, #00a884);
  color: #fff;
  box-shadow: 0 5px 14px rgba(0, 168, 132, 0.26);
}

.vente-page .bouton:disabled {
  opacity: 0.7;
  box-shadow: none;
}

.vente-page .bouton.contour {
  border: 1.5px solid var(--vert);
  color: var(--vert);
}

.vente-page .etp-actions .etp-retour {
  width: auto;
  flex: 0 0 auto;
}

.vente-page .etp-actions .vente-submit { flex: 1; }

.vente-page .vente-spinner {
  width: 18px;
  height: 18px;
  border: 2.5px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: vente-tourne 0.7s linear infinite;
}

@keyframes vente-tourne {
  to { transform: rotate(360deg); }
}

/* ───── Étape 3 : dépôt ───── */
.vente-page .vente-confirmation {
  display: flex;
  flex-direction: column;
  gap: 10px;
  animation: vente-entree 0.25s ease-out both;
}

.vente-page .vt-banniere {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: var(--rayon);
  background: linear-gradient(135deg, #0b2e26, #0f4a3b);
  color: #fff;
}

.vente-page .vt-banniere-logo {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  flex-shrink: 0;
}

.vente-page .vt-banniere > div {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.vente-page .vt-banniere-etiquette {
  font-size: 12px;
  opacity: 0.8;
}

.vente-page .vt-banniere strong {
  font-size: 18px;
  font-weight: 800;
}

.vente-page .vt-reseau {
  font-size: 12.5px;
  opacity: 0.85;
}

/* Adresse / MEMO */
.vente-page .vente-adresse-zone {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.vente-page .vente-adresse-zone label {
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.2;
}

.vente-page .vente-adresse-boite {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 8px 8px 12px;
  border: 1.5px solid var(--bord);
  border-radius: 12px;
  background: var(--fond);
}

.vente-page .vente-adresse-boite code {
  flex: 1;
  min-width: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
  line-height: 1.3;
  word-break: break-all;
}

.vente-page .vente-copier {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 12px;
  border: none;
  border-radius: 999px;
  background: var(--vert);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.vente-page .vente-copier.copie {
  background: var(--vert-clair);
  color: var(--vert-fonce);
}

.vente-page .vente-aide-adresse {
  margin: 0;
  font-size: 12px;
  line-height: 1.3;
  color: var(--gris);
}

/* Détails */
.vente-page .vente-details {
  border: 1.5px solid var(--bord);
  border-radius: var(--rayon);
  background: #fff;
  overflow: hidden;
}

.vente-page .vente-detail-ligne {
  display: flex;
  flex-direction: column;
  padding: 8px 14px;
  border-bottom: 1px solid var(--bord);
}

.vente-page .vente-detail-ligne:last-child { border-bottom: none; }

.vente-page .vente-detail-ligne span {
  font-size: 12px;
  line-height: 1.2;
  color: var(--gris);
}

.vente-page .vente-detail-ligne strong {
  font-size: 14px;
  line-height: 1.25;
  font-weight: 600;
  word-break: break-all;
}

/* « Où en êtes-vous ? » */
.vente-page .etp-deroule-boite {
  padding: 12px 14px;
  border: 1.5px solid var(--bord);
  border-radius: var(--rayon);
  background: #fff;
}

.vente-page .etp-deroule-titre {
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 700;
}

.vente-page .etp-deroule {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.vente-page .etp-deroule li {
  position: relative;
  display: flex;
  flex-direction: column;
  padding-left: 22px;
}

.vente-page .etp-deroule li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 4px;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: #d5dbe0;
}

.vente-page .etp-deroule li.fait::before { background: var(--vert); }

.vente-page .etp-deroule li.actuel::before {
  background: #fff;
  border: 3px solid var(--vert);
}

.vente-page .etp-deroule li strong {
  font-size: 13.5px;
  line-height: 1.25;
}

.vente-page .etp-deroule li span {
  font-size: 12px;
  line-height: 1.3;
  color: var(--gris);
}

/* Actions finales */
.vente-page .vente-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 2px;
}

.vente-page .vente-lien-discret {
  display: block;
  padding: 8px;
  text-align: center;
  color: var(--gris);
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
}

/* Tablette / ordinateur */
@media (min-width: 640px) {
  .vente-page {
    padding-top: 24px;
    padding-bottom: 40px;
  }
  .vente-page .vente-pied-formulaire {
    margin: 16px 0 0;
    border: 1px solid var(--bord);
    border-radius: var(--rayon);
  }
}

/* Moins de mouvement si demandé */
@media (prefers-reduced-motion: reduce) {
  .vente-page .vente-panneau,
  .vente-page .vente-confirmation { animation: none; }
  .vente-page .bouton { transition: none; }
}
`;

// Bouton « Copier » réutilisé pour l'adresse et le MEMO.
function BoutonCopier({ copie, onClick, label }) {
  return (
    <button
      type="button"
      className={`vente-copier ${copie ? 'copie' : ''}`}
      onClick={onClick}
      aria-label={label}
    >
      {copie ? (
        <>
          <span aria-hidden="true">✓</span> Copié
        </>
      ) : (
        <>
          <span aria-hidden="true">▢</span> Copier
        </>
      )}
    </button>
  );
}

export default function Vendre() {
  const [etape, setEtape] = useState(0);
  const [choix, setChoix] = useState({
    crypto: 'USDT',
    reseau: 'TRC20',
  });

  const [depot, setDepot] = useState(telVide());
  const [commande, setCommande] = useState(null);
  const [copie, setCopie] = useState(false);
  const [copieMemo, setCopieMemo] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  // À chaque changement d'étape : retour en haut + focus sur le titre.
  const titreRef = useRef(null);
  const premiereFois = useRef(true);
  useEffect(() => {
    if (premiereFois.current) {
      premiereFois.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    titreRef.current?.focus({ preventScroll: true });
  }, [etape]);

  function suivant() {
    setErreur('');
    setEtape((e) => Math.min(e + 1, DERNIERE_FORMULAIRE));
  }

  function precedent() {
    setErreur('');
    setEtape((e) => Math.max(e - 1, 0));
  }

  function soumettre(e) {
    e.preventDefault();
    if (etape < DERNIERE_FORMULAIRE) {
      suivant();
      return;
    }
    valider();
  }

  async function valider() {
    setErreur('');

    const numero = (depot.numero || '').replace(/\s+/g, '');

    if (!numero) {
      setErreur('Veuillez saisir votre numéro de dépôt.');
      return;
    }

    if (!/^\d{6,15}$/.test(numero)) {
      setErreur(
        'Votre numéro semble invalide. Vérifiez les chiffres saisis.'
      );
      return;
    }

    setEnvoi(true);

    try {
      const reponse = await fetch('/api/commandes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'vente',
          ...choix,
          indicatif: depot.indicatif,
          numero,
          operateur: depot.operateur,
          prenom: lire('prenom', '') || 'Client',
        }),
      });

      const data = await reponse.json().catch(() => ({}));

      if (!reponse.ok) {
        setErreur(
          data.erreur || 'Une erreur est survenue. Réessayez.'
        );
        return;
      }

      // Vérifier que le serveur a fourni les informations nécessaires.
      if (!data.reference || !data.adresseDepot) {
        setErreur(
          'La réponse du serveur est incomplète. ' +
            'Contactez le support avant tout transfert de cryptomonnaies.'
        );
        return;
      }

      const nouvelleCommande = {
        id: data.reference,
        type: 'vente',
        date: new Date().toISOString(),
        statut: data.statut,
        ...choix,
        adresseDepot: data.adresseDepot,
        // MEMO obligatoire pour certains réseaux (ex. XRP) : sans lui, les fonds sont perdus.
        memoDepot: memoPour(choix.crypto, choix.reseau),
        numeroDepot: `${depot.indicatif} ${numero}`,
        operateurDepot: depot.operateur,
      };

      // 1. Enregistrer la commande localement.
      ajouterCommande({
        id: nouvelleCommande.id,
        type: nouvelleCommande.type,
        date: nouvelleCommande.date,
        statut: nouvelleCommande.statut,
        crypto: choix.crypto,
        reseau: choix.reseau,
      });

      // 2. Enregistrer l'ID de la commande pour le chat
      if (data.id) {
        localStorage.setItem('derniere_commande_id', data.id);
      }

      // 3. Afficher les instructions de dépôt (étape 3).
      setCommande(nouvelleCommande);
      window.scrollTo({ top: 0 });
    } catch (erreurCreation) {
      console.error(
        'Erreur lors de la création de la demande de vente :',
        erreurCreation
      );

      setErreur(
        'Impossible de terminer la demande. Vérifiez votre connexion ' +
          'et consultez votre tableau de bord avant de réessayer.'
      );
    } finally {
      setEnvoi(false);
    }
  }

  async function copier(texte, marquerCopie) {
    try {
      await navigator.clipboard.writeText(texte);
      marquerCopie(true);

      setTimeout(() => marquerCopie(false), 1800);
    } catch {
      setErreur(
        'Impossible de copier automatiquement. ' +
          'Sélectionnez et copiez le texte.'
      );
    }
  }

  // ───────── Étape 3 : dépôt des cryptomonnaies ─────────
  if (commande) {
    const reseau = nomReseau(commande.crypto, commande.reseau);
    const infoCrypto = CRYPTOS.find((c) => c.code === commande.crypto);

    return (
      <section className="page vente-page">
        <style>{CSS}</style>

        <header className="vente-entete">
          <h1>Envoyez vos {commande.crypto}</h1>
          <Etapes etapes={ETAPES} courante={2} />
        </header>

        <div className="vente-confirmation">
          <div className="vt-banniere">
            {infoCrypto?.logo && (
              <img
                src={infoCrypto.logo}
                alt=""
                width="40"
                height="40"
                className="vt-banniere-logo"
              />
            )}

            <div>
              <span className="vt-banniere-etiquette">Dépôt à effectuer</span>
              <strong>{infoCrypto?.nom || commande.crypto}</strong>
              <span className="vt-reseau">Réseau {reseau}</span>
            </div>
          </div>

          <div className="vente-avertissement">
            <span aria-hidden="true">!</span>
            <p>
              Envoyez uniquement des {commande.crypto} via le réseau{' '}
              <strong>{reseau}</strong>. Vérifiez le réseau et l'adresse
              dans votre portefeuille avant de confirmer le transfert.
            </p>
          </div>

          <div className="vente-adresse-zone">
            <label htmlFor="adresse-depot">Adresse de dépôt</label>

            <div className="vente-adresse-boite">
              <code id="adresse-depot">{commande.adresseDepot}</code>

              <BoutonCopier
                copie={copie}
                onClick={() => copier(commande.adresseDepot, setCopie)}
                label="Copier l'adresse de dépôt"
              />
            </div>

            <p className="vente-aide-adresse">
              Utilisez le bouton Copier pour éviter les erreurs de saisie.
            </p>
          </div>

          {commande.memoDepot && (
            <>
              <div className="vente-avertissement">
                <span aria-hidden="true">!</span>
                <p>
                  <strong>MEMO obligatoire.</strong> Pour ce réseau, vous
                  devez renseigner l'adresse <strong>et</strong> le MEMO
                  (aussi appelé tag). Sans le MEMO, vos fonds seront
                  perdus.
                </p>
              </div>

              <div className="vente-adresse-zone">
                <label htmlFor="memo-depot">MEMO / Tag de destination</label>

                <div className="vente-adresse-boite">
                  <code id="memo-depot">{commande.memoDepot}</code>

                  <BoutonCopier
                    copie={copieMemo}
                    onClick={() => copier(commande.memoDepot, setCopieMemo)}
                    label="Copier le MEMO"
                  />
                </div>
              </div>
            </>
          )}

          {erreur && (
            <p role="alert" className="vente-erreur">
              <span aria-hidden="true">!</span>
              {erreur}
            </p>
          )}

          <div className="vente-details">
            <div className="vente-detail-ligne">
              <span>Référence de l'opération</span>
              <strong>{commande.id}</strong>
            </div>

            <div className="vente-detail-ligne">
              <span>Recevoir les FCFA sur</span>
              <strong>{commande.operateurDepot}</strong>
            </div>

            <div className="vente-detail-ligne">
              <span>Numéro Mobile Money</span>
              <strong>{commande.numeroDepot}</strong>
            </div>
          </div>

          <div className="etp-deroule-boite">
            <h3 className="etp-deroule-titre">Où en êtes-vous ?</h3>
            <ol className="etp-deroule">
              <li className="fait">
                <strong>Demande créée</strong>
                <span>Votre adresse de dépôt est prête.</span>
              </li>
              <li className="actuel">
                <strong>Envoi de vos {commande.crypto}</strong>
                <span>À l'adresse ci-dessus, uniquement sur le réseau {reseau}.</span>
              </li>
              <li>
                <strong>Réception de vos FCFA</strong>
                <span>Sur votre Mobile Money, après vérification de vos fonds.</span>
              </li>
            </ol>
          </div>

          <div className="vente-info-paiement">
            <span aria-hidden="true">ⓘ</span>
            <p>
              Après votre transfert, le traitement dépend de la réception
              et de la vérification des fonds. Le versement en FCFA n'est
              pas confirmé par le simple affichage de cette adresse.
            </p>
          </div>

          <div className="vente-actions">
            <Link href="/dashboard" className="bouton plein">
              Suivre mon opération <span aria-hidden="true">→</span>
            </Link>

            <Link href="/messages" className="bouton contour">
              Discuter avec le support
            </Link>

            <Link href="/accueil" className="vente-lien-discret">
              Retour à l'accueil
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // ───────── Étapes 1 et 2 : création de la demande ─────────
  const cryptoChoisie = CRYPTOS.find((c) => c.code === choix.crypto);
  const reseauNom = nomReseau(choix.crypto, choix.reseau);

  return (
    <section className="page vente-page">
      <style>{CSS}</style>

      {/* En-tête : juste le titre, puis les étapes */}
      <header className="vente-entete">
        <h1>Vente de crypto</h1>
        <Etapes etapes={ETAPES} courante={etape} />
      </header>

      <form onSubmit={soumettre} className="formulaire vente-formulaire" noValidate>
        <div className="vente-panneau" key={etape}>
          <div className="vente-bloc-titre">
            <div>
              <p className="etp-compteur">
                Étape {etape + 1} sur {ETAPES.length}
              </p>
              <h2 ref={titreRef} tabIndex={-1}>
                {TEXTES[etape].titre}
              </h2>
              <p>{TEXTES[etape].texte}</p>
            </div>
          </div>

          {/* ÉTAPE 1 — Crypto et réseau */}
          {etape === 0 && (
            <>
              <ChoixCrypto valeur={choix} onChange={setChoix} />

              <div className="etp-info">
                <span aria-hidden="true">ⓘ</span>
                <p>
                  Vous enverrez vos cryptos sur le réseau choisi ici :
                  vérifiez qu'il est bien disponible dans votre portefeuille.
                </p>
              </div>
            </>
          )}

          {/* ÉTAPE 2 — Paiement */}
          {etape === 1 && (
            <>
              <span className="etp-puce">
                {cryptoChoisie?.logo && (
                  <img src={cryptoChoisie.logo} alt="" width="22" height="22" />
                )}
                {choix.crypto} · {reseauNom}
              </span>

              <ChampTelephone
                label="Numéro de réception Mobile Money"
                aide="Vérifiez que le numéro est correct et accessible."
                valeur={depot}
                onChange={(v) => {
                  setDepot(v);
                  if (erreur) setErreur('');
                }}
                avecOperateur
              />
            </>
          )}
        </div>

        {erreur && (
          <p role="alert" className="vente-erreur">
            <span aria-hidden="true">!</span>
            {erreur}
          </p>
        )}

        {/* Navigation */}
        <div className="vente-pied-formulaire">
          <div className="etp-actions">
            {etape > 0 && (
              <button
                type="button"
                className="bouton etp-retour"
                onClick={precedent}
                disabled={envoi}
              >
                <span aria-hidden="true">←</span>&nbsp;Retour
              </button>
            )}

            <button
              className="bouton plein vente-submit"
              type="submit"
              disabled={envoi}
            >
              {envoi ? (
                <>
                  <span className="vente-spinner" />
                  Préparation…
                </>
              ) : etape === DERNIERE_FORMULAIRE ? (
                <>
                  Obtenir mon adresse de dépôt
                  <span aria-hidden="true">→</span>
                </>
              ) : (
                <>
                  Continuer
                  <span aria-hidden="true">→</span>
                </>
              )}
            </button>
          </div>

          {etape === DERNIERE_FORMULAIRE && (
            <p className="vente-conditions">
              Vérifiez toujours le réseau avant d'envoyer vos cryptomonnaies.
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
