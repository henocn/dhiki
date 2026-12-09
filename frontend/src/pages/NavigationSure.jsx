import { BellOff, Check, EyeOff, Lock, LogOut, MessageCircle, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { EnTetePage } from '../components/contenus/PageTexte.jsx';
import { FilKente } from '../components/ui.jsx';
import { deconnecter, useCompte } from '../lib/compte.js';
import { toutEffacer } from '../lib/local.js';
import { quitterLeSite } from '../lib/quitter.js';

/*
 * « Naviguer en sécurité » : quitter vite, navigation privée, historique, téléphone partagé.
 * Les manipulations par navigateur sont à revérifier à chaque nouvelle version des applications.
 */

const NAVIGATEURS = [
  {
    id: 'chrome',
    nom: 'Chrome',
    prive: ['Touche les trois points ⋮ en haut à droite.', 'Choisis « Nouvel onglet de navigation privée ».', 'Ouvre Dhiki dans cet onglet.'],
    historique: ['Touche ⋮ puis « Historique ».', 'Touche la croix à côté de chaque page Dhiki.', 'Ou choisis « Effacer les données de navigation » pour tout effacer.'],
  },
  {
    id: 'safari',
    nom: 'Safari (iPhone)',
    prive: ['Touche l’icône des onglets (deux carrés) en bas.', 'Glisse jusqu’à « Privée ».', 'Ouvre un nouvel onglet et va sur Dhiki.'],
    historique: ['Touche l’icône en forme de livre, puis l’horloge.', 'Glisse vers la gauche sur une page Dhiki pour la supprimer.', 'Ou touche « Effacer » pour tout effacer.'],
  },
  {
    id: 'samsung',
    nom: 'Samsung Internet',
    prive: ['Touche l’icône des onglets en bas.', 'Choisis « Activer le mode Secret ».', 'Ouvre Dhiki dans ce mode.'],
    historique: ['Touche le menu ≡ puis « Historique ».', 'Appuie longtemps sur une page Dhiki.', 'Choisis « Supprimer ».'],
  },
  {
    id: 'opera',
    nom: 'Opera',
    prive: ['Touche l’icône des onglets.', 'Passe sur « Privé ».', 'Ouvre Dhiki dans un onglet privé.'],
    historique: ['Ouvre le menu (ton profil ou le « O »).', 'Choisis « Historique ».', 'Supprime les pages Dhiki une à une, ou tout l’historique.'],
  },
];

const PARTAGE = [
  { icone: Lock, texte: 'Mets un code de verrouillage sur ton téléphone si tu peux.' },
  { icone: EyeOff, texte: 'N’ajoute pas Dhiki à ton écran d’accueil ni à tes favoris si quelqu’un d’autre utilise le téléphone.' },
  { icone: BellOff, texte: 'Dhiki n’envoie jamais de notification, de SMS ni d’e-mail. Rien ne s’affichera sans que tu l’ouvres.' },
  { icone: MessageCircle, texte: 'Un lien partagé sur WhatsApp reste visible dans la conversation : supprime le message si besoin.' },
];

// Page « Naviguer en sécurité ».
export default function NavigationSure() {
  return (
    <>
      <EnTetePage
        titre="Chercher de l’aide, sans que personne ne le sache."
        intro="C’est ton droit. Voici comment garder ta visite sur Dhiki pour toi, surtout si tu partages ton téléphone avec ta famille."
        aside={<Quitter />}
      />
      <Navigateurs />
      <TelephonePartage />
      <EffacerDonnees />
    </>
  );
}

// Le bouton « Quitter ce site » et le raccourci Maj ×3, montrés en vrai.
function Quitter() {
  return (
    <div className="rounded-(--radius-panel) bg-indigo-deep p-7 text-white sm:p-9">
      <p className="font-display text-[1.5rem] leading-tight font-semibold text-white">Quelqu’un arrive&nbsp;? Quitte en une seconde.</p>
      <p className="mt-3 text-white/75">
        Le bouton « Quitter ce site », ici et sur la page Aide, remplace aussitôt Dhiki par une page de météo. Le raccourci clavier marche sur toutes les pages. Dhiki ne reste pas derrière le bouton « retour ».
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-4">
        <button type="button" onClick={quitterLeSite} className="btn btn-sombre">
          <LogOut size={18} aria-hidden="true" />
          Quitter ce site
        </button>
        <span className="flex items-center gap-2 text-white/70">
          ou appuie 3 fois sur
          {[0, 1, 2].map((i) => (
            <kbd key={i} className="rounded-lg border border-white/25 border-b-[3px] bg-white/8 px-2.5 py-1 font-sans text-[0.9rem] font-semibold text-white">
              Maj
            </kbd>
          ))}
        </span>
      </div>
      <p className="mt-5 text-[0.92rem] text-white/60">Attention, ce bouton te fait vraiment quitter le site. Les pages déjà visitées restent dans l’historique : vois plus bas comment les effacer.</p>
    </div>
  );
}

// Navigation privée et historique, navigateur par navigateur.
function Navigateurs() {
  const [choix, setChoix] = useState(NAVIGATEURS[0].id);
  const nav = NAVIGATEURS.find((n) => n.id === choix);
  return (
    <section className="conteneur pt-8 sm:pt-12" aria-labelledby="nav-titre">
      <h2 id="nav-titre" className="titre-section">
        Ne pas laisser de traces
      </h2>
      <p className="intro-section mt-3">Choisis le navigateur que tu utilises. Si tu ne sais pas, c’est sûrement Chrome sur Android, ou Safari sur iPhone.</p>
      <div className="masquer-defilement mt-6 flex gap-7 overflow-x-auto border-b border-line sm:gap-9" role="radiogroup" aria-label="Ton navigateur">
        {NAVIGATEURS.map((n) => (
          <button
            key={n.id}
            type="button"
            role="radio"
            aria-checked={choix === n.id}
            onClick={() => setChoix(n.id)}
            className={`group relative flex min-h-13 shrink-0 cursor-pointer items-center text-[1.02rem] font-medium whitespace-nowrap transition-colors ${choix === n.id ? 'text-ink' : 'text-ink-soft hover:text-ink'}`}
          >
            {n.nom}
            <FilKente actif={choix === n.id} className="absolute inset-x-0 bottom-0" />
          </button>
        ))}
      </div>
      <div className="mt-10 grid gap-12 lg:grid-cols-2 lg:gap-0" aria-live="polite">
        <Etapes titre="Ouvrir Dhiki en navigation privée" note="Rien n’est gardé dans l’historique. Mais ton journal et ta météo seront effacés quand tu fermeras l’onglet." etapes={nav.prive} />
        <Etapes titre="Effacer Dhiki de l’historique" note="À faire après ta visite, si tu n’étais pas en navigation privée." etapes={nav.historique} className="lg:border-l lg:border-line lg:pl-12" />
      </div>
    </section>
  );
}

// Colonne d'étapes numérotées en grands chiffres (vraie séquence).
function Etapes({ titre, note, etapes, className = '' }) {
  return (
    <div className={`lg:pr-12 ${className}`}>
      <h3 className="text-[1.4rem] font-semibold">{titre}</h3>
      <ol className="mt-6 grid gap-5">
        {etapes.map((e, i) => (
          <li key={e} className="grid grid-cols-[2.75rem_1fr] items-baseline">
            <span className="font-quote text-[2.6rem] leading-none text-ink" aria-hidden="true">
              {i + 1}
            </span>
            <span className="text-[1.05rem]">{e}</span>
          </li>
        ))}
      </ol>
      <p className="mt-6 border-l-2 border-gold pl-4 text-[0.95rem] text-ink-soft">{note}</p>
    </div>
  );
}

// Conseils pour un téléphone partagé.
function TelephonePartage() {
  return (
    <section className="conteneur pt-20 sm:pt-28" aria-labelledby="partage-titre">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
        <div>
          <h2 id="partage-titre" className="titre-section">
            Sur un téléphone partagé
          </h2>
          <p className="mt-4 text-ink-soft">
            Ton journal, ta météo et tes favoris sont enregistrés sur le téléphone, pas chez nous. Quelqu’un qui ouvre Dhiki sur ce même téléphone pourrait donc les voir.
          </p>
        </div>
        <ul className="self-center border-b border-line">
          {PARTAGE.map(({ icone: I, texte }) => (
            <li key={texte} className="flex gap-4 border-t border-line py-5">
              <I size={20} className="mt-1 shrink-0 text-ink-soft" aria-hidden="true" />
              <span className="text-[1.05rem]">{texte}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// Effacement de Dhiki sur ce téléphone (déconnexion comprise), avec une confirmation en deux temps.
function EffacerDonnees() {
  const [etape, setEtape] = useState('repos');
  const { compte } = useCompte();

  // Déconnecte et efface tout du téléphone après confirmation.
  async function effacer() {
    if (compte) await deconnecter();
    toutEffacer();
    setEtape('fait');
  }

  return (
    <section className="conteneur pt-20 sm:pt-28" aria-labelledby="effacer-titre">
      <div className="flex flex-col gap-6 rounded-(--radius-panel) bg-surface-2 p-7 sm:p-10 md:flex-row md:items-center md:justify-between">
        <div className="max-w-[56ch]">
          <h2 id="effacer-titre" className="text-[clamp(1.6rem,3vw,2.1rem)] font-semibold">
            Tout effacer de ce téléphone
          </h2>
          <p className="mt-2 text-ink-soft">
            {compte ? 'Tu es déconnecté·e et tout ce que Dhiki a gardé sur ce téléphone disparaît. Ton compte, lui, garde tes affaires.' : 'Tes réglages et ce que Dhiki a gardé sur ce téléphone disparaissent.'}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3" aria-live="polite">
          {etape === 'repos' && (
            <button type="button" className="btn btn-contour" onClick={() => setEtape('confirmer')}>
              <Trash2 size={18} aria-hidden="true" />
              Tout effacer
            </button>
          )}
          {etape === 'confirmer' && (
            <>
              <button type="button" className="btn btn-indigo" onClick={effacer}>
                <Trash2 size={18} aria-hidden="true" />
                Oui, tout effacer
              </button>
              <button type="button" className="btn btn-discret" onClick={() => setEtape('repos')}>
                Garder mes données
              </button>
            </>
          )}
          {etape === 'fait' && (
            <p className="flex items-center gap-2 font-semibold text-palm">
              <Check size={20} aria-hidden="true" />
              C’est effacé.{' '}
              <Link to="/" className="lien">
                Revenir à l’accueil
              </Link>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
