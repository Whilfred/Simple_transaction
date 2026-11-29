'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ChoixCrypto from '@/components/ChoixCrypto';
import ChampTelephone from '@/components/ChampTelephone';
import Etapes from '@/components/Etapes';
import { CRYPTOS, tauxPour, telVide, nomReseau } from '@/lib/config';
import { adresseValide, aideAdresse } from '@/lib/adresses';
import { ajouterCommande, lire } from '@/lib/storage';
import { redirigerVersWhatsApp } from '@/lib/whatsapp';

import {
  erreurMontant,
  erreurAdresse,
  erreurTelephone,
  messageServeur,
} from '@/lib/erreurs';

import '../etapes.css';

// L'achat se fait en 4 étapes distinctes.
const ETAPES = ['Crypto', 'Montant', 'Adresse', 'Contact'];
const DERNIERE = ETAPES.length - 1;

const TEXTES = [
  {
    titre: 'Votre cryptomonnaie',
    texte: 'Choisissez la monnaie et le réseau de réception.',
  },
  {
    titre: "Montant de l'achat",
    texte: 'Indiquez combien vous souhaitez payer en FCFA.',
  },
  {
    titre: 'Adresse de réception',
    texte: "Indiquez l'adresse du portefeuille qui recevra vos fonds.",
  },
  {
    titre: 'Vos coordonnées',
    texte: 'Renseignez votre numéro Mobile Money puis vérifiez le récapitulatif.',
  },
];

// Champ à vérifier avant de quitter chaque étape (étape 1 : rien à vérifier).
const CHAMP_PAR_ETAPE = [null, 'montant', 'adresse', 'telephone'];

// Styles de l'écran de confirmation (actions finales)
const st = {
  actions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    width: '100%',
    marginTop: '4px',
  },
  boutonSupport: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    width: '100%',
    padding: '14px 20px',
    borderRadius: '14px',
    border: 'none',
    background: 'linear-gradient(135deg, #25D366 0%, #00a884 100%)',
    color: '#ffffff',
    fontSize: '15.5px',
    fontWeight: 600,
    textDecoration: 'none',
    cursor: 'pointer',
    boxShadow: '0 6px 16px rgba(0,168,132,0.30)',
  },
  boutonSecondaire: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    padding: '13px 20px',
    borderRadius: '14px',
    border: '1.5px solid #00a884',
    backgroundColor: '#ffffff',
    color: '#00a884',
    fontSize: '15px',
    fontWeight: 600,
    textDecoration: 'none',
  },
  lienDiscret: {
    display: 'block',
    textAlign: 'center',
    padding: '8px',
    color: '#667781',
    fontSize: '14px',
    fontWeight: 500,
    textDecoration: 'none',
  },
};

// CSS de la page (intégré : pas de fichier séparé)
const CSS = `
.achat-page {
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

.achat-page *,
.achat-page *::before,
.achat-page *::after {
  box-sizing: border-box;
}

/* En-tête : titre + étapes */
.achat-page .achat-entete {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}

.achat-page .achat-entete h1 {
  margin: 0;
  font-size: 22px;
  line-height: 1.1;
  letter-spacing: -0.02em;
}

/* Panneau d'étape */
.achat-page .etp-panneau {
  display: flex;
  flex-direction: column;
  gap: 12px;
  animation: achat-entree 0.25s ease-out both;
}

@keyframes achat-entree {
  from { opacity: 0; transform: translateX(12px); }
  to { opacity: 1; transform: none; }
}

.achat-page .achat-bloc-titre { display: block; }

.achat-page .etp-compteur {
  margin: 0 0 1px;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.2;
  color: var(--gris);
}

.achat-page .achat-bloc-titre h2 {
  margin: 0;
  font-size: 18px;
  line-height: 1.2;
  letter-spacing: -0.01em;
  outline: none;
}

.achat-page .achat-bloc-titre p:not(.etp-compteur) {
  margin: 2px 0 0;
  font-size: 13.5px;
  line-height: 1.3;
  color: var(--gris);
}

/* Champs */
.achat-page .champ {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.achat-page .champ label {
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.2;
}

.achat-page input[type='text'],
.achat-page input[type='number'],
.achat-page input[type='tel'],
.achat-page input:not([type]),
.achat-page select {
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

.achat-page input:focus,
.achat-page select:focus {
  border-color: var(--vert);
  box-shadow: 0 0 0 3px rgba(0, 168, 132, 0.15);
}

.achat-page input[aria-invalid='true'] {
  border-color: var(--rouge);
  box-shadow: 0 0 0 3px rgba(217, 45, 32, 0.1);
}

.achat-page input[type='number']::-webkit-outer-spin-button,
.achat-page input[type='number']::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
.achat-page input[type='number'] { -moz-appearance: textfield; }

/* Champ montant avec FCFA intégré */
.achat-page .achat-montant-input {
  position: relative;
  display: flex;
  align-items: center;
}

.achat-page .achat-montant-input input {
  padding-right: 72px;
  font-size: 20px;
  font-weight: 700;
  min-height: 54px;
}

.achat-page .achat-devise {
  position: absolute;
  right: 14px;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--gris);
  pointer-events: none;
}

.achat-page .achat-montant-input.invalide input { border-color: var(--rouge); }

.achat-page .achat-aide {
  font-size: 12.5px;
  line-height: 1.3;
  color: var(--gris);
}

.achat-page .achat-erreur {
  font-size: 12.5px;
  line-height: 1.3;
  font-weight: 500;
  color: var(--rouge);
}

/* Estimation */
.achat-page .achat-estimation {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 16px;
  border-radius: var(--rayon);
  background: linear-gradient(135deg, #0b2e26, #0f4a3b);
  color: #fff;
}

.achat-page .estimation-label {
  display: block;
  font-size: 12.5px;
  line-height: 1.2;
  opacity: 0.8;
  margin-bottom: 2px;
}

.achat-page .estimation-valeur {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 24px;
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.achat-page .estimation-valeur span {
  font-size: 14px;
  font-weight: 600;
  opacity: 0.85;
}

.achat-page .estimation-icone {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.14);
  font-size: 16px;
}

.achat-page .achat-note-taux {
  margin: -4px 0 0;
  font-size: 12.5px;
  line-height: 1.3;
  color: var(--gris);
}

/* Puce crypto */
.achat-page .etp-puce {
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

/* Bandeaux info / avertissement */
.achat-page .etp-info,
.achat-page .achat-avertissement,
.achat-page .confirmation-note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  font-size: 12.5px;
  line-height: 1.35;
}

.achat-page .etp-info,
.achat-page .confirmation-note {
  background: var(--vert-clair);
  color: #0b4a3b;
}

.achat-page .achat-avertissement {
  background: var(--orange-clair);
  color: #7a4b00;
}

.achat-page .etp-info p,
.achat-page .achat-avertissement p,
.achat-page .confirmation-note p { margin: 0; }

.achat-page .etp-info > span,
.achat-page .achat-avertissement > span,
.achat-page .confirmation-note > span {
  flex-shrink: 0;
  font-weight: 700;
}

.achat-page .achat-erreur-global {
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

/* Téléphone */
.achat-page .achat-telephone {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* Récapitulatif */
.achat-page .etp-recap {
  border: 1.5px solid var(--bord);
  border-radius: var(--rayon);
  background: #fff;
  overflow: hidden;
}

.achat-page .etp-recap-titre {
  margin: 0;
  padding: 9px 14px;
  font-size: 14px;
  font-weight: 700;
  background: var(--fond);
  border-bottom: 1px solid var(--bord);
}

.achat-page .etp-recap dl { margin: 0; }

.achat-page .etp-recap-ligne {
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-areas:
    'label action'
    'valeur action';
  align-items: center;
  column-gap: 10px;
  row-gap: 0;
  padding: 8px 14px;
  border-bottom: 1px solid var(--bord);
}

.achat-page .etp-recap-ligne:last-child { border-bottom: none; }

.achat-page .etp-recap-ligne dt {
  grid-area: label;
  font-size: 12px;
  line-height: 1.2;
  color: var(--gris);
}

.achat-page .etp-recap-ligne dd {
  grid-area: valeur;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 14px;
  line-height: 1.25;
  font-weight: 600;
  word-break: break-all;
}

.achat-page .etp-modifier {
  grid-area: action;
  min-height: 32px;
  padding: 0 12px;
  border: none;
  border-radius: 999px;
  background: var(--vert-clair);
  color: var(--vert-fonce);
  font-size: 12.5px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

/* Barre d'actions collée en bas */
.achat-page .achat-pied-formulaire {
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

.achat-page .achat-securite {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-bottom: 8px;
  font-size: 12px;
  line-height: 1.2;
  color: var(--gris);
}

.achat-page .etp-actions {
  display: flex;
  gap: 8px;
}

.achat-page .etp-actions .bouton {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 50px;
  padding: 0 18px;
  border-radius: 14px;
  font-size: 16px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  transition: transform 0.12s, opacity 0.15s;
}

.achat-page .etp-actions .bouton:active { transform: scale(0.97); }

.achat-page .etp-actions .etp-retour {
  flex: 0 0 auto;
  border: 1.5px solid var(--bord);
  background: #fff;
  color: var(--encre);
}

.achat-page .etp-actions .achat-submit {
  flex: 1;
  border: none;
  background: linear-gradient(135deg, #25d366, #00a884);
  color: #fff;
  box-shadow: 0 5px 14px rgba(0, 168, 132, 0.26);
}

.achat-page .etp-actions .achat-submit:disabled {
  opacity: 0.7;
  box-shadow: none;
}

.achat-page .achat-spinner {
  width: 18px;
  height: 18px;
  border: 2.5px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: achat-tourne 0.7s linear infinite;
}

@keyframes achat-tourne {
  to { transform: rotate(360deg); }
}

/* Confirmation */
.achat-page .confirmation-achat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
  padding-top: 4px;
  animation: achat-entree 0.3s ease-out both;
}

.achat-page .achat-surtitre {
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--vert-fonce);
}

.achat-page .confirmation-icone {
  width: 64px;
  height: 64px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--vert-clair);
  color: var(--vert);
}

.achat-page .confirmation-icone svg {
  width: 32px;
  height: 32px;
}

.achat-page .confirmation-achat h1 {
  margin: 0;
  font-size: 24px;
  line-height: 1.1;
  letter-spacing: -0.02em;
}

.achat-page .confirmation-description {
  margin: 0;
  font-size: 14px;
  line-height: 1.35;
  color: var(--gris);
}

.achat-page .reference-achat,
.achat-page .confirmation-detail {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 14px;
  border: 1.5px solid var(--bord);
  border-radius: 12px;
  background: #fff;
  text-align: left;
}

.achat-page .reference-achat {
  background: var(--vert-clair);
  border-color: transparent;
}

.achat-page .reference-achat span,
.achat-page .confirmation-detail span {
  font-size: 12px;
  line-height: 1.2;
  color: var(--gris);
}

.achat-page .reference-achat strong {
  font-size: 18px;
  letter-spacing: 0.02em;
  color: var(--vert-fonce);
}

.achat-page .confirmation-detail strong { font-size: 15px; }

.achat-page .confirmation-note {
  width: 100%;
  text-align: left;
}

/* Tablette / ordinateur */
@media (min-width: 640px) {
  .achat-page {
    padding-top: 24px;
    padding-bottom: 40px;
  }
  .achat-page .achat-pied-formulaire {
    margin: 16px 0 0;
    border: 1px solid var(--bord);
    border-radius: var(--rayon);
  }
}

/* Moins de mouvement si demandé */
@media (prefers-reduced-motion: reduce) {
  .achat-page .etp-panneau,
  .achat-page .confirmation-achat { animation: none; }
  .achat-page .etp-actions .bouton { transition: none; }
}
`;

function raccourcir(adresse) {
  const a = adresse.trim();
  return a.length > 20 ? `${a.slice(0, 10)}…${a.slice(-8)}` : a;
}

export default function Acheter() {
  const [etape, setEtape] = useState(0);
  const [choix, setChoix] = useState({
    crypto: 'USDT',
    reseau: 'TRC20',
  });
  const [montant, setMontant] = useState('');
  const [adresse, setAdresse] = useState('');
  const [tel, setTel] = useState(telVide());
  const [envoye, setEnvoye] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  const [err, setErr] = useState({
    montant: '',
    adresse: '',
    telephone: '',
    global: '',
  });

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

  const fcfa = Number(montant) || 0;

  // L'estimation n'est fiable que pour les cryptos à ~1 $ (USDT, USDC).
  // Pour les autres (BTC, ETH, SOL…), le prix varie : il est confirmé par l'équipe.
  const cryptoChoisie = CRYPTOS.find((c) => c.code === choix.crypto);
  const estimable = !!cryptoChoisie?.estimable;
  const estimation =
    estimable && fcfa > 0 ? (fcfa / tauxPour(fcfa)).toFixed(2) : null;
  const reseauNom = nomReseau(choix.crypto, choix.reseau);

  function verifierChamp(champ) {
    let message = '';

    if (champ === 'montant') message = erreurMontant(montant);
    if (champ === 'adresse') {
      message = erreurAdresse(
        choix.reseau,
        adresse,
        adresseValide,
        aideAdresse
      );
    }
    if (champ === 'telephone') {
      message = erreurTelephone(tel.numero);
    }

    setErr((e) => ({ ...e, [champ]: message || '' }));
    return !message;
  }

  function changerChoix(nouveau) {
    setChoix(nouveau);
    // Le réseau a pu changer : l'adresse saisie doit être revérifiée.
    setErr((e) => ({ ...e, adresse: '' }));
  }

  function suivant() {
    const champ = CHAMP_PAR_ETAPE[etape];
    if (champ && !verifierChamp(champ)) return;
    setEtape((e) => Math.min(e + 1, DERNIERE));
  }

  function precedent() {
    setEtape((e) => Math.max(e - 1, 0));
  }

  function soumettre(e) {
    e.preventDefault();
    if (etape < DERNIERE) {
      suivant();
      return;
    }
    valider();
  }

  async function valider() {
    setErr({
      montant: '',
      adresse: '',
      telephone: '',
      global: '',
    });

    // On revérifie tout : en cas d'erreur, on ramène le client à l'étape concernée.
    const okMontant = verifierChamp('montant');
    const okAdresse = verifierChamp('adresse');
    const okTel = verifierChamp('telephone');

    if (!okMontant) return setEtape(1);
    if (!okAdresse) return setEtape(2);
    if (!okTel) return;

    setEnvoi(true);

    try {
      const reponse = await fetch('/api/commandes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'achat',
          ...choix,
          montantFcfa: fcfa,
          adresse: adresse.trim(),
          indicatif: tel.indicatif,
          numero: tel.numero,
          operateur: tel.operateur,
          prenom: lire('prenom', '') || 'Client',
        }),
      });

      const data = await reponse.json().catch(() => ({}));

      if (!reponse.ok) {
        setErr((x) => ({
          ...x,
          global: messageServeur(data.erreur),
        }));
        return;
      }

      // On enregistre tout AVANT la redirection WhatsApp,
      // pour ne rien perdre si la page est quittée.
      ajouterCommande({
        id: data.reference,
        type: 'achat',
        date: new Date().toISOString(),
        statut: data.statut,
        ...choix,
        montantFcfa: fcfa,
      });

      // On garde l'ID de la commande pour le chat
      if (data.id) {
        localStorage.setItem('derniere_commande_id', data.id);
      }

      setEnvoye({
        id: data.reference,
        telephone: `${tel.indicatif} ${tel.numero.trim()}`,
        operateur: tel.operateur,
      });

      const messageWhatsApp = [
        'Bonjour ExCrypt ! Je viens de créer une demande d’achat.',
        '',
        `Référence : ${data.reference}`,
        `Cryptomonnaie : ${choix.crypto}`,
        `Réseau : ${reseauNom}`,
        `Montant à payer : ${fcfa.toLocaleString('fr-FR')} FCFA`,
        `Montant estimé à recevoir : ${
          estimation ? `${estimation} ${choix.crypto}` : 'À confirmer'
        }`,
        `Adresse de réception : ${adresse.trim()}`,
        `Opérateur Mobile Money : ${tel.operateur}`,
        `Mon numéro : ${tel.indicatif} ${tel.numero.trim()}`,
        '',
        'Merci de me guider pour la suite de mon achat.',
      ].join('\n');

      redirigerVersWhatsApp(messageWhatsApp);
    } catch (erreurEnvoi) {
      setErr((x) => ({
        ...x,
        global: messageServeur(erreurEnvoi.message),
      }));
    } finally {
      setEnvoi(false);
    }
  }

  // Confirmation
  if (envoye) {
    return (
      <section className="page achat-page">
        <style>{CSS}</style>

        <div className="confirmation-achat">
          <div className="confirmation-icone">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m5 12 4 4L19 6" />
            </svg>
          </div>

          <span className="achat-surtitre">EXCRYPT · ACHAT</span>
          <h1>Demande envoyée !</h1>

          <p className="confirmation-description">
            Votre demande a bien été transmise. Notre équipe vous
            contactera pour la suite du paiement.
          </p>

          <div className="reference-achat">
            <span>Référence de votre opération</span>
            <strong>{envoye.id}</strong>
          </div>

          <div className="confirmation-detail">
            <span>Numéro de contact</span>
            <strong>{envoye.telephone}</strong>
          </div>

          <div className="confirmation-detail">
            <span>Opérateur Mobile Money</span>
            <strong>{envoye.operateur}</strong>
          </div>

          <div className="confirmation-note">
            <span aria-hidden="true">ⓘ</span>
            <p>
              Attendez les instructions de paiement et vérifiez toujours
              les informations avant d'envoyer de l'argent.
            </p>
          </div>

          <div style={st.actions}>
            {/* Action principale : discuter avec le support */}
            <Link href="/messages" style={st.boutonSupport}>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              Discuter avec le support
            </Link>

            <Link href="/dashboard" style={st.boutonSecondaire}>
              Voir mes opérations
            </Link>

            <Link href="/accueil" style={st.lienDiscret}>
              Retour à l'accueil
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="page achat-page">
      <style>{CSS}</style>

      {/* En-tête : juste le titre, puis les étapes */}
      <header className="achat-entete">
        <h1>Achat de crypto</h1>
        <Etapes etapes={ETAPES} courante={etape} />
      </header>

      <form onSubmit={soumettre} className="formulaire achat-formulaire" noValidate>
        <div className="achat-bloc etp-panneau" key={etape}>
          <div className="achat-bloc-titre">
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
              <ChoixCrypto valeur={choix} onChange={changerChoix} />

              <div className="etp-info">
                <span aria-hidden="true">ⓘ</span>
                <p>
                  Le réseau choisi doit être celui de votre portefeuille de
                  réception : c'est lui qui détermine le format de l'adresse.
                </p>
              </div>
            </>
          )}

          {/* ÉTAPE 2 — Montant */}
          {etape === 1 && (
            <>
              <div className="champ achat-champ">
                <label htmlFor="montant">Montant à payer</label>

                <div className={`achat-montant-input ${err.montant ? 'invalide' : ''}`}>
                  <input
                    id="montant"
                    type="number"
                    inputMode="numeric"
                    min="1000"
                    max="1000000"
                    placeholder="50 000"
                    value={montant}
                    onChange={(e) => {
                      setMontant(e.target.value);
                      if (err.montant) {
                        setErr((x) => ({ ...x, montant: '' }));
                      }
                    }}
                    onBlur={() => montant && verifierChamp('montant')}
                    aria-invalid={!!err.montant}
                  />
                  <span className="achat-devise">FCFA</span>
                </div>

                {err.montant ? (
                  <small role="alert" className="achat-erreur">
                    {err.montant}
                  </small>
                ) : (
                  <small className="achat-aide">
                    Montant autorisé selon les limites de la plateforme.
                  </small>
                )}
              </div>

              <div className="achat-estimation">
                <div>
                  <span className="estimation-label">Vous recevrez environ</span>
                  <div className="estimation-valeur">
                    {estimable ? (
                      <>
                        {estimation || '0.00'}
                        <span>{choix.crypto}</span>
                      </>
                    ) : (
                      <>
                        À confirmer
                        <span>{choix.crypto}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="estimation-icone" aria-hidden="true">
                  ↗
                </div>
              </div>

              <p className="achat-note-taux">
                {estimable
                  ? 'Estimation indicative selon le taux applicable à votre montant.'
                  : `Le prix du ${choix.crypto} varie en permanence : le montant exact vous sera confirmé par notre équipe avant le paiement.`}
              </p>
            </>
          )}

          {/* ÉTAPE 3 — Adresse */}
          {etape === 2 && (
            <>
              <span className="etp-puce">
                {cryptoChoisie?.logo && (
                  <img src={cryptoChoisie.logo} alt="" width="22" height="22" />
                )}
                {choix.crypto} · {reseauNom}
              </span>

              <div className="champ achat-champ">
                <label htmlFor="adresse">
                  Adresse {choix.crypto} ({reseauNom})
                </label>

                <input
                  id="adresse"
                  value={adresse}
                  onChange={(e) => {
                    setAdresse(e.target.value);
                    if (err.adresse) {
                      setErr((x) => ({ ...x, adresse: '' }));
                    }
                  }}
                  onBlur={() => adresse && verifierChamp('adresse')}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Collez votre adresse de portefeuille"
                  aria-invalid={!!err.adresse}
                />

                {err.adresse ? (
                  <small role="alert" className="achat-erreur">
                    {err.adresse}
                  </small>
                ) : (
                  <small className="achat-aide">
                    Vérifiez que l'adresse correspond au réseau sélectionné.
                  </small>
                )}
              </div>

              <div className="achat-avertissement">
                <span aria-hidden="true">!</span>
                <p>
                  Une adresse ou un réseau incorrect peut entraîner la perte
                  définitive des fonds. Vérifiez attentivement avant de continuer.
                </p>
              </div>
            </>
          )}

          {/* ÉTAPE 4 — Téléphone + récapitulatif */}
          {etape === 3 && (
            <>
              <div className="achat-telephone">
                <ChampTelephone
                  label="Votre numéro de téléphone"
                  valeur={tel}
                  onChange={(v) => {
                    setTel(v);
                    if (err.telephone) {
                      setErr((x) => ({ ...x, telephone: '' }));
                    }
                  }}
                  avecOperateur
                />

                {err.telephone && (
                  <small role="alert" className="achat-erreur">
                    {err.telephone}
                  </small>
                )}
              </div>

              <div className="etp-recap">
                <h3 className="etp-recap-titre">Récapitulatif</h3>
                <dl>
                  <div className="etp-recap-ligne">
                    <dt>Cryptomonnaie et réseau</dt>
                    <dd>
                      {cryptoChoisie?.logo && (
                        <img src={cryptoChoisie.logo} alt="" width="20" height="20" />
                      )}
                      {choix.crypto} · {reseauNom}
                    </dd>
                    <button type="button" className="etp-modifier" onClick={() => setEtape(0)}>
                      Modifier
                    </button>
                  </div>

                  <div className="etp-recap-ligne">
                    <dt>Montant à payer</dt>
                    <dd>{fcfa.toLocaleString('fr-FR')} FCFA</dd>
                    <button type="button" className="etp-modifier" onClick={() => setEtape(1)}>
                      Modifier
                    </button>
                  </div>

                  <div className="etp-recap-ligne">
                    <dt>Vous recevrez environ</dt>
                    <dd>
                      {estimation ? `${estimation} ${choix.crypto}` : 'À confirmer'}
                    </dd>
                  </div>

                  <div className="etp-recap-ligne">
                    <dt>Adresse de réception</dt>
                    <dd>{raccourcir(adresse)}</dd>
                    <button type="button" className="etp-modifier" onClick={() => setEtape(2)}>
                      Modifier
                    </button>
                  </div>
                </dl>
              </div>
            </>
          )}
        </div>

        {/* Erreur générale */}
        {err.global && (
          <p role="alert" className="achat-erreur-global">
            <span aria-hidden="true">!</span>
            {err.global}
          </p>
        )}

        {/* Navigation */}
        <div className="achat-pied-formulaire">
          {etape === DERNIERE && (
            <div className="achat-securite">
              <span aria-hidden="true">♧</span>
              <span>Vérifiez les informations avant de confirmer.</span>
            </div>
          )}

          <div className={'etp-actions' + (etape > 0 ? ' avec-retour' : '')}>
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
              className="bouton plein achat-submit"
              type="submit"
              disabled={envoi}
            >
              {envoi ? (
                <>
                  <span className="achat-spinner" />
                  Envoi en cours…
                </>
              ) : etape === DERNIERE ? (
                <>
                  Confirmer ma demande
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
        </div>
      </form>
    </section>
  );
}
