import { env } from '../config/env.js';
import { query } from '../db/pool.js';
import { envoyerAlerteEquipe } from './mail.service.js';

const DELAI_WEBHOOK_MS = 5000;

// Lien vers la liste des demandes d'urgence dans le back-office.
function lienBackoffice() {
  return `${env.ADMIN_URL}/admin/urgences`;
}

// Construit le texte de l'alerte : type, numéro, heure et lien, jamais de donnée personnelle.
function texteAlerte(d) {
  const description =
    d.type === 'inconnu'
      ? [
          'Un·e visiteur·se a ouvert l’aide d’urgence et choisi l’option « parler à un·e professionnel·le ».',
          'Aucune donnée personnelle n’a été collectée. Merci de vous assurer que la ligne est joignable en ce moment.',
        ]
      : [
          'Un·e jeune demande que l’équipe contacte une personne de confiance pour la mettre en relation.',
          'Les informations de contact sont consultables uniquement dans le back-office (connexion requise).',
        ];
  return [
    `Demande n° ${d.id} — ${d.creeLe.toISOString()}`,
    '',
    ...description,
    '',
    `Traiter la demande : ${lienBackoffice()}`,
  ].join('\n');
}

// Notifie un webhook externe (ex. workflow n8n → WhatsApp/Telegram) ; journalise les erreurs sans les propager.
async function notifierWebhook(d) {
  if (!env.ALERTE_WEBHOOK_URL) return false;
  try {
    const reponse = await fetch(env.ALERTE_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evenement: 'urgence.nouvelle', type: d.type, id: d.id, creeLe: d.creeLe.toISOString(), lien: lienBackoffice() }),
      signal: AbortSignal.timeout(DELAI_WEBHOOK_MS),
    });
    if (!reponse.ok) console.error(`Webhook d’alerte : réponse HTTP ${reponse.status}.`);
    return reponse.ok;
  } catch (error) {
    console.error('Échec du webhook d’alerte :', error.message);
    return false;
  }
}

// Enregistre une demande d'aide puis prévient l'équipe (email et webhook), sans faire attendre le visiteur.
export async function createDemandeUrgence(body) {
  const proche = body.type === 'proche';
  const { rows } = await query(
    `INSERT INTO demandes_urgence (type, prenom, proche_nom, proche_lien, proche_telephone, message, consentement_le)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id::int AS id, type, cree_le`,
    [
      body.type,
      proche ? (body.prenom ?? null) : null,
      proche ? body.procheNom : null,
      proche ? (body.procheLien ?? null) : null,
      proche ? body.procheTelephone : null,
      proche ? (body.message ?? null) : null,
      proche ? new Date() : null,
    ],
  );

  const demande = { id: rows[0].id, type: rows[0].type, creeLe: rows[0].cree_le };
  const sujet = proche ? `[Dhiki] Mise en relation demandée (n° ${demande.id})` : `[Dhiki] Alerte urgence anonyme (n° ${demande.id})`;
  envoyerAlerteEquipe(sujet, texteAlerte(demande)).catch((error) => console.error('Échec de l’email d’alerte :', error.message));
  notifierWebhook(demande);

  return { id: demande.id, type: demande.type };
}
