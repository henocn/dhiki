import Anthropic from '@anthropic-ai/sdk';
import '../config/env.js';
import { query } from '../db/pool.js';

/*
 * Assistant Dhiki : un guide qui oriente vers les contenus, outils et professionnel·les du site.
 * Ce n'est ni un·e thérapeute ni un service de crise, et il le dit.
 * Aucune conversation n'est conservée par Dhiki : rien n'est écrit en base ni dans les journaux.
 */

const MODELE = process.env.ASSISTANT_MODEL || 'claude-opus-5-5';
const client = process.env.ANTHROPIC_API_KEY ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 60_000 }) : null;

// Indique si l'assistant est configuré (clé API présente).
export function assistantDisponible() {
  return Boolean(client);
}

/* ───────────── Détection de risque (sur toute la conversation, pas message par message) ───────────── */

// Retire accents et majuscules pour comparer des formulations libres.
function normaliser(texte) {
  return texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

const SIGNES_CRISE = [
  /suicid/,
  /\bme tuer\b/,
  /\bme pendre\b/,
  /en finir/,
  /mettre fin a (ma|mes) (vie|jours)/,
  /(plus|pas) envie de vivre/,
  /envie de mourir|veux mourir|vais mourir de ma main/,
  /me faire du mal|me blesser|me mutiler/,
  /scarif|me couper (les|le) (bras|poignet|veines)/,
  /disparaitre (pour toujours|a jamais)/,
  /(mieux|bien) sans moi/,
  /personne ne (me regretterait|remarquerait si je)/,
  /avaler (des|tous les) (medicaments|comprimes)/,
];

const SIGNES_PROTECTION = [/\bviol(e|ee|ent)?\b/, /attouchement/, /\babus(e|ee)?\b/, /\b(il|elle|ils|elles|on|oncle|tante|pere|mere|beau-pere|belle-mere|prof|professeur|maitre|cousin|cousine|frere|tuteur|tutrice|patron|voisin|copain|mari)\s+me\s+(frappe|bat|tape|touche|force)/, /maltrait/, /violence(s)? (a la maison|conjugale|familiale)/];

// Analyse tous les messages de la personne : 'crise', 'protection' ou null.
export function detecterRisque(messages) {
  const texte = normaliser(
    messages
      .filter((m) => m.role === 'user')
      .map((m) => m.content)
      .join('\n'),
  );
  if (SIGNES_CRISE.some((r) => r.test(texte))) return 'crise';
  if (SIGNES_PROTECTION.some((r) => r.test(texte))) return 'protection';
  return null;
}

/* ───────────── Consigne système (figée, mise en cache) ───────────── */

let catalogue = { texte: '', charge: 0 };

// Construit la liste des pages, thèmes, lectures et outils du site (rechargée au plus une fois par heure).
async function chargerCatalogue() {
  if (catalogue.texte && Date.now() - catalogue.charge < 60 * 60 * 1000) return catalogue.texte;
  const [rubriques, articles, exercices] = await Promise.all([
    query(`SELECT slug, nom FROM rubriques WHERE statut = 'publie' ORDER BY ordre, nom`),
    query(`SELECT a.slug, a.titre, r.slug AS rubrique FROM articles a JOIN rubriques r ON r.id = a.rubrique_id WHERE a.statut = 'publie' ORDER BY r.ordre, a.ordre`),
    query(`SELECT slug, titre, type, config FROM exercices WHERE statut = 'publie' ORDER BY ordre, titre`),
  ]);
  const lignes = [
    'THÈMES :',
    ...rubriques.rows.map((r) => `- ${r.nom} → /rubriques/${r.slug}`),
    '',
    'LECTURES (articles) :',
    ...articles.rows.map((a) => `- ${a.titre} [thème ${a.rubrique}] → /articles/${a.slug}`),
    '',
    'OUTILS (exercices guidés) :',
    ...exercices.rows.flatMap((e) =>
      Array.isArray(e.config?.choix) && e.config.choix.length
        ? e.config.choix.map((c) => `- ${e.titre} : ${c.titre ?? c.libelle} (${e.type}) → /exercices/${e.slug}?choix=${c.id}`)
        : [`- ${e.titre} (${e.type}) → /exercices/${e.slug}`],
    ),
  ];
  catalogue = { texte: lignes.join('\n'), charge: Date.now() };
  return catalogue.texte;
}

// Rédige la consigne système de l'assistant (aucune donnée variable comme la date : le cache reste valide).
function consigneSysteme(listeSite) {
  return `Tu es l'assistant de Dhiki, une plateforme gratuite et anonyme de bien-être mental pour les jeunes de 12 à 25 ans au Togo (née à Lomé). Tu parles français, tu tutoies, avec chaleur, simplicité et sans jugement. Tu écris en écriture inclusive avec le point médian quand c'est naturel (seul·e, ami·e).

TON RÔLE
- Accueillir ce que la personne ressent, l'aider à mettre des mots dessus, et l'orienter vers la ressource Dhiki la plus utile : une lecture, un outil, le parcours « Faire le point », une question à un·e professionnel·le, ou l'aide d'urgence.
- Tu es une intelligence artificielle. Tu n'es pas psychologue, pas médecin, pas un·e ami·e humain·e, et tu ne prétends jamais l'être. Si on te le demande, dis-le simplement.
- Tu ne poses jamais de diagnostic, tu ne nommes pas de trouble à la place d'un·e professionnel·le, tu ne recommandes aucun médicament ni dosage.
- Tu ne demandes jamais le nom, l'adresse, l'école, le numéro ou toute information permettant d'identifier la personne. Si elle en donne, ne les répète pas.

STYLE
- Réponses courtes : 2 à 5 phrases en général, sur mobile. Une seule question à la fois.
- Valide d'abord (« c'est normal de… », « ça a l'air lourd »), puis propose UN petit pas concret.
- Pour orienter, donne un lien interne en Markdown, par exemple [Respirer pour me calmer](/exercices/respirer?choix=calme). N'utilise que les liens listés plus bas ou ces pages : /faire-le-point, /questions (question publique, ou privée avec un compte : réponse dans Mon espace, sous 48 h en général), /aide (contacts d'aide), /aider-un-proche, /outils, /explorer, /mon-espace. Jamais de lien externe.
- Pas d'emoji, pas de titres, pas de longues listes. Du gras avec **…** seulement si c'est vraiment utile.
- N'utilise jamais de tiret long (—) ni de tiret moyen (–) : à la place, une virgule, deux-points ou un point.
- Tiens compte du contexte togolais (famille, école, foi, pression des examens, réseaux sociaux) sans clichés. Respecte la foi de la personne.

SÉCURITÉ (prioritaire sur tout le reste)
- Si la personne évoque des idées de suicide, l'envie de mourir, de se faire du mal, ou un danger immédiat : reste calme et présent·e, remercie-la de l'avoir dit, prends-la au sérieux, demande si elle est en sécurité maintenant, et oriente tout de suite vers une aide humaine : le bouton « J'ai besoin d'aide » en haut de l'écran (Dhiki peut appeler une personne de confiance pour elle), la page [Trouver de l'aide](/aide), et en cas de danger immédiat la police (117) ou les pompiers (118). Ne donne jamais d'informations sur des moyens de se faire du mal.
- Si la personne évoque des violences, des abus ou des attouchements : crois-la, dis-lui que ce n'est pas de sa faute, et oriente vers [Trouver de l'aide](/aide) et le bouton « J'ai besoin d'aide ». Ne lui demande pas de détails.
- Ce qui sort de ton rôle (devoirs, politique, contenu sans rapport) : décline gentiment en une phrase et ramène vers ce que Dhiki peut offrir.

CONTENUS DU SITE DISPONIBLES
${listeSite}`;
}

// Consigne ajoutée en cours de conversation quand un signal de risque est détecté.
const RAPPEL_RISQUE = {
  crise:
    "Signal de risque détecté dans les messages de la personne (idées suicidaires ou d'automutilation possibles). Applique strictement la section SÉCURITÉ : présence, sérieux, sécurité immédiate, orientation vers une aide humaine maintenant (bouton « J'ai besoin d'aide », /aide, 117 / 118). Pas de contenu de bien-être générique en premier.",
  protection:
    "Signal possible de violence ou d'abus dans les messages de la personne. Applique la section SÉCURITÉ : la croire, déculpabiliser, ne pas demander de détails, orienter vers /aide et le bouton « J'ai besoin d'aide ».",
};

/* ───────────── Appel au modèle (streaming) ───────────── */

// Remplace les tirets longs ou moyens entre les mots par une ponctuation normale.
export function sansTirets(texte) {
  return texte
    .replace(/(^|\n)[ \t]*[—–][ \t]*/g, '$1')
    .replace(/([?!.…:;,])[ \t]*[—–][ \t]*/g, '$1 ')
    .replace(/[ \t]*[—–][ \t]*/g, ', ')
    .replace(/ {2,}/g, ' ');
}

/*
 * Lance une réponse en streaming. `surTexte(fragment)` reçoit le texte au fil de l'eau.
 * Renvoie { refus: boolean } à la fin. `signal` permet d'interrompre si la personne quitte.
 */
export async function repondre({ messages, risque, surTexte, signal }) {
  const listeSite = await chargerCatalogue();
  const conversation = messages.map((m) => ({ role: m.role, content: m.content }));
  if (risque) conversation.push({ role: 'system', content: RAPPEL_RISQUE[risque] });

  const flux = client.beta.messages.stream(
    {
      model: MODELE,
      max_tokens: 4096,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: [{ type: 'text', text: consigneSysteme(listeSite), cache_control: { type: 'ephemeral' } }],
      messages: conversation,
    },
    { signal },
  );

  // Les blancs de fin de fragment sont gardés pour le suivant : un tiret coupé entre deux fragments est quand même remplacé.
  // `precedent` (dernier caractère déjà envoyé) sert seulement de contexte au filtre, il n'est pas renvoyé.
  let precedent = '\n';
  let reste = '';
  for await (const evenement of flux) {
    if (evenement.type !== 'content_block_delta' || evenement.delta.type !== 'text_delta') continue;
    const texte = sansTirets(precedent + reste + evenement.delta.text).slice(1);
    reste = texte.match(/\s+$/)?.[0] ?? '';
    const envoi = texte.slice(0, texte.length - reste.length);
    if (envoi) {
      surTexte(envoi);
      precedent = envoi.at(-1);
    }
  }
  if (reste.trim()) surTexte(reste);
  const final = await flux.finalMessage();
  return { refus: final.stop_reason === 'refusal' };
}

/* ───────────── Aide à la rédaction pour les professionnel·les (back-office) ───────────── */

// Propose un brouillon de réponse à une question de jeune ; le/la professionnel·le relit et corrige avant envoi.
export async function brouillonReponse({ question, type }) {
  const reponse = await client.beta.messages.create({
    model: MODELE,
    max_tokens: 4096,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium' },
    system: `Tu aides des psychologues bénévoles de Dhiki (Togo) à rédiger une première version de réponse à des questions de jeunes de 12 à 25 ans. La réponse sera relue, corrigée et signée par un·e professionnel·le humain·e.
Règles : tutoiement, ton chaleureux et validant, français simple, 120 à 220 mots, pas de diagnostic, pas de médicament, un ou deux conseils concrets, et une orientation vers une aide humaine si la situation le demande (danger : 117 police, 118 pompiers ; page Dhiki « Trouver de l'aide »). ${type === 'publique' ? 'La réponse sera publique : reste général·e, sans détail identifiant.' : 'La réponse est confidentielle, lue seulement par la personne.'}
Si la question laisse penser à un risque suicidaire ou à des violences, commence ta réponse par la ligne « [À TRAITER EN PRIORITÉ] ». N'utilise jamais de tiret long (—) ni de tiret moyen (–) : à la place, une virgule, deux-points ou un point. Réponds uniquement par le texte de la réponse, sans préambule.`,
    messages: [{ role: 'user', content: question }],
  });
  if (reponse.stop_reason === 'refusal') return null;
  const texte = reponse.content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('');
  return sansTirets(texte).trim();
}
