import { randomUUID } from 'node:crypto';
import '../config/env.js';

/*
 * Assistant Dhiki branché sur un agent Dify (https://dify.ai).
 * La consigne, le modèle et la base de connaissance sont réglés dans Dify ; ici on ne fait que relayer la conversation.
 * Rien n'est conservé par Dhiki : ni en base, ni dans les journaux.
 */

const CLE = process.env.DIFY_API_KEY?.trim() || '';
const BASE = (process.env.DIFY_API_URL?.trim() || 'https://dify.dekaeditions.tg/v1').replace(/\/$/, '');
const DELAI_MS = 90_000;

// Indique si Dify est configuré (clé API présente).
export function difyDisponible() {
  return Boolean(CLE);
}

// Consigne ajoutée au message quand un signal de risque est détecté : l'agent la reçoit avec le texte de la personne.
const RAPPEL = {
  crise: "[Consigne Dhiki : signal possible d'idées suicidaires ou d'automutilation. Reste calme et présent·e, prends la personne au sérieux, demande si elle est en sécurité maintenant et oriente tout de suite vers le bouton « Urgence » (en haut de l'écran) et les numéros 117 ou 118.]",
  protection: "[Consigne Dhiki : signal possible de violence ou d'abus. Crois la personne, dis-lui que ce n'est pas sa faute, ne demande pas de détails, oriente vers /aide et le bouton « Urgence ».]",
};

/*
 * Dify garde lui-même l'historique d'une conversation : on envoie seulement le dernier message,
 * avec l'identifiant de conversation renvoyé par Dify au premier échange.
 * Chaque conversation a son propre identifiant de personne, tiré au hasard : Dify ne peut pas relier deux conversations.
 */
export async function repondreDify({ message, conversationId, personne, risque, surTexte, signal }) {
  const query = risque ? `${message}\n\n${RAPPEL[risque]}` : message;
  const delai = AbortSignal.timeout(DELAI_MS);
  const reponse = await fetch(`${BASE}/chat-messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${CLE}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      inputs: {},
      query,
      response_mode: 'streaming',
      conversation_id: conversationId || '',
      user: personne || `dhiki-${randomUUID()}`,
      auto_generate_name: false,
    }),
    signal: signal ? AbortSignal.any([signal, delai]) : delai,
  });

  if (!reponse.ok || !reponse.body) {
    const erreur = new Error('Dify a refusé la demande');
    erreur.status = reponse.status;
    // Conversation inconnue (expirée ou effacée dans Dify) : l'appelant peut repartir de zéro.
    erreur.conversationPerdue = reponse.status === 404 && Boolean(conversationId);
    throw erreur;
  }

  let conversation = conversationId || null;
  let texteComplet = '';
  const lecteur = reponse.body.getReader();
  const decodeur = new TextDecoder();
  let tampon = '';

  // Traite un événement SSE de Dify.
  const traiter = (ev) => {
    if (ev.conversation_id) conversation = ev.conversation_id;
    if ((ev.event === 'message' || ev.event === 'agent_message') && ev.answer) {
      texteComplet += ev.answer;
      surTexte(ev.answer);
    } else if (ev.event === 'message_replace' && typeof ev.answer === 'string') {
      // La modération de Dify remplace la réponse : on l'envoie comme un remplacement.
      texteComplet = ev.answer;
      surTexte(ev.answer, { remplace: true });
    } else if (ev.event === 'error') {
      const erreur = new Error('Erreur Dify');
      erreur.status = ev.status;
      erreur.code = ev.code;
      throw erreur;
    }
  };

  for (;;) {
    const { value, done } = await lecteur.read();
    if (done) break;
    tampon += decodeur.decode(value, { stream: true });
    const blocs = tampon.split(/\r?\n\r?\n/);
    tampon = blocs.pop();
    for (const bloc of blocs) {
      const ligne = bloc.split(/\r?\n/).find((l) => l.startsWith('data:'));
      if (!ligne) continue;
      let ev;
      try {
        ev = JSON.parse(ligne.slice(5).trim());
      } catch {
        continue;
      }
      traiter(ev);
    }
  }
  return { conversationId: conversation, texte: texteComplet };
}
