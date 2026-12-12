import { ArrowRight, ExternalLink, LogOut, MapPin, MessageCircle, Phone, Users } from 'lucide-react';
import { Link } from 'react-router';
import MotifOutil from '../components/illustrations/MotifOutil.jsx';
import { useUrgence } from '../components/urgence/UrgenceContext.jsx';
import { Chargement, EtatErreur } from '../components/ui.jsx';
import { ECOUTE, lienWhatsApp, SECOURS } from '../content/aide.js';
import { useApi } from '../lib/api.js';
import { quitterLeSite } from '../lib/quitter.js';
import { RESPIRER_CALME } from '../lib/outils.js';

/*
 * Page « Trouver de l'aide » : écran sourd (indigo profond, peu de couleur), les secours d'abord.
 * Conseils « en attendant » : À FAIRE RELIRE par un·e professionnel·le avant la mise en ligne.
 */

const EN_ATTENDANT = [
  { texte: 'Va dans un endroit où tu te sens en sécurité, si possible près d’autres personnes.' },
  { texte: 'Respire lentement : inspire par le nez en comptant jusqu’à 4, souffle par la bouche jusqu’à 6. Recommence cinq fois.' },
  { texte: 'Envoie un message à quelqu’un. Pas besoin d’expliquer, ces mots suffisent :', bulle: 'Je ne vais pas bien, tu peux venir ?' },
  { texte: 'Si tu as des pensées de te faire du mal, éloigne ce qui pourrait servir à le faire, ou demande à quelqu’un de le garder.' },
  { texte: 'Rappelle-toi qu’une crise monte comme une vague, puis redescend. Tu n’as qu’à tenir les prochaines minutes.' },
];

// Numéro de téléphone nettoyé pour un lien « tel: ».
function tel(numero) {
  return `tel:${numero.replace(/[^\d+]/g, '')}`;
}

// Page « Trouver de l'aide ».
export default function Aide() {
  return (
    <>
      <Secours />
      <ParlerAQuelquun />
      <ContactsVerifies />
      <EnAttendant />
    </>
  );
}

// Sortie rapide, calme mais visible : une phrase pour dire à quoi elle sert, un bouton, le raccourci clavier.
function SortieRapide() {
  return (
    <div className="flex flex-col gap-4 border-b border-white/10 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
      <p className="max-w-[60ch] text-[0.95rem] text-white/70">
        Si quelqu’un risque de voir ton écran, ce bouton remplace aussitôt Dhiki par une page météo. Tu peux aussi appuyer trois fois sur{' '}
        <kbd className="rounded-md border border-white/25 border-b-[3px] bg-white/8 px-1.5 py-0.5 font-sans text-[0.85rem] font-semibold text-white">Maj</kbd>.
      </p>
      <button type="button" onClick={quitterLeSite} className="btn btn-sombre btn-sm shrink-0 self-start sm:self-auto">
        <LogOut size={16} aria-hidden="true" />
        Quitter ce site
      </button>
    </div>
  );
}

// Bandeau sombre : sortie rapide, puis danger immédiat avec les numéros des secours en très grand.
function Secours() {
  const { ouvrirUrgence } = useUrgence();
  return (
    <section className="bg-indigo-deep text-white" aria-labelledby="aide-titre">
      <div className="conteneur">
        <SortieRapide />
        <div className="grid gap-10 pt-12 pb-16 sm:pt-16 sm:pb-24 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-10">
          <div className="lg:col-span-7">
            <h1 id="aide-titre" className="max-w-[14ch] text-[clamp(2.5rem,5.6vw,4.2rem)] leading-[1.04] font-semibold tracking-[-0.022em] text-white">
              Tu n’as pas à traverser ça seul·e.
            </h1>
            <p className="mt-6 max-w-[44ch] text-[1.15rem] leading-relaxed text-white/75">
              Prends une seconde. Ici, tout est rangé du plus urgent au plus doux. Choisis ce qui te semble le plus simple maintenant.
            </p>
          </div>

          <div className="lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:pt-2">
            <p className="font-display text-[1.3rem] leading-snug font-semibold text-white">Ta vie ou celle de quelqu’un est en danger maintenant&nbsp;?</p>
            <p className="mt-1 text-white/70">Appelle tout de suite, c’est gratuit.</p>
            <ul className="mt-6 grid gap-3">
              {SECOURS.filter((s) => s.numero).map((s) => (
                <li key={s.numero}>
                  <a href={tel(s.numero)} className="flex items-center gap-5 rounded-2xl bg-clay px-6 py-4 text-on-clay transition-transform active:scale-[0.98]">
                    <span className="font-display text-[3.4rem] leading-none font-semibold tracking-tight">{s.numero}</span>
                    <span className="grow font-semibold">{s.nom}</span>
                    <Phone size={22} aria-hidden="true" />
                    <span className="sr-only">Appeler le {s.numero}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-l-2 border-gold pl-5 lg:col-span-7 lg:row-start-2 lg:self-start">
            <p className="text-white/75">Ce n’est pas une urgence vitale, mais ça ne va pas&nbsp;?</p>
            <button type="button" onClick={ouvrirUrgence} className="btn btn-gold mt-3">
              <Users size={18} aria-hidden="true" />
              Choisir avec qui parler
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

// Les façons de parler à quelqu'un, de la plus directe à la plus douce, chacune montrée telle qu'elle se passe.
function ParlerAQuelquun() {
  const { ouvrirUrgence } = useUrgence();
  const ecouteJoignable = Boolean(ECOUTE.telephone || ECOUTE.whatsapp);
  const facons = [
    {
      titre: 'Qu’on prévienne un·e proche',
      texte: 'Donne le numéro d’une personne de confiance : l’équipe l’appelle pour qu’elle vienne vers toi, avec tact.',
      action: (
        <button type="button" onClick={() => ouvrirUrgence('proche')} className="lien inline-flex min-h-11 items-center gap-1.5 text-left">
          Choisir la personne
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      ),
      apercu: (
        <div className="w-full max-w-[240px] -rotate-1 rounded-2xl bg-surface p-4 shadow-soft">
          <p className="text-[0.78rem] font-semibold text-ink-faint">Personne de confiance</p>
          <p className="mt-1 font-semibold text-ink">Ma grande sœur</p>
          <p className="mt-1 font-mono text-[0.95rem] tracking-[0.08em] text-ink-soft">+228 •• •• •• ••</p>
        </div>
      ),
    },
    {
      titre: 'Écrire à un·e professionnel·le',
      texte: 'Une question confidentielle. Le ou la pro ne voit pas ton nom, et sa réponse arrive dans Mon espace.',
      action: (
        <Link to="/questions?type=confidentielle" className="lien inline-flex min-h-11 items-center gap-1.5">
          Écrire ma question
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      ),
      apercu: (
        <div className="flex w-full max-w-[240px] rotate-1 items-center gap-3 rounded-2xl bg-[#141a4a] px-4 py-3 text-white shadow-soft">
          <span className="size-2.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
          <p className="text-[0.9rem] font-semibold">Réponse arrivée dans Mon espace</p>
        </div>
      ),
    },
    {
      titre: 'Respirer 2 minutes',
      texte: 'Pour faire redescendre la vague, là, tout de suite. Un guide à suivre des yeux.',
      action: (
        <Link to={RESPIRER_CALME} className="lien inline-flex min-h-11 items-center gap-1.5">
          Commencer
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      ),
      apercu: <MotifOutil type="respiration" couleur="var(--ink)" accent="var(--lagoon)" className="h-24 w-36" />,
    },
  ];
  return (
    <section className="conteneur pt-16 sm:pt-24" aria-labelledby="parler-titre">
      <h2 id="parler-titre" className="titre-section">
        Parler à quelqu’un
      </h2>
      <p className="intro-section mt-3">Pas besoin d’avoir les bons mots. Dire « ça ne va pas » est déjà un grand pas.</p>

      {ecouteJoignable && (
        <div className="mt-8 flex flex-col gap-5 rounded-(--radius-panel) bg-indigo-tint p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <p className="font-display text-[1.5rem] font-semibold">{ECOUTE.nom}</p>
            <p className="mt-1 text-ink-soft">{ECOUTE.description}</p>
            {ECOUTE.horaires && <p className="mt-1 text-[0.95rem] font-semibold">{ECOUTE.horaires}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {ECOUTE.telephone && (
              <a href={tel(ECOUTE.telephone)} className="btn btn-indigo">
                <Phone size={18} aria-hidden="true" />
                Appeler le {ECOUTE.telephone}
              </a>
            )}
            {ECOUTE.whatsapp && (
              <a href={lienWhatsApp(ECOUTE.whatsapp)} target="_blank" rel="noreferrer" className="lien inline-flex min-h-11 items-center gap-1.5">
                <MessageCircle size={17} aria-hidden="true" />
                Écrire sur WhatsApp
              </a>
            )}
          </div>
        </div>
      )}

      <ul className="mt-10 border-b border-line">
        {facons.map(({ titre, texte, action, apercu }) => (
          <li key={titre} className="grid gap-5 border-t border-line py-8 md:grid-cols-12 md:items-center md:gap-8">
            <div className="flex h-28 items-center justify-center rounded-(--radius-card) bg-surface-2 px-5 md:col-span-4 lg:col-span-3">{apercu}</div>
            <div className="md:col-span-5 lg:col-span-6">
              <h3 className="text-[1.35rem] font-semibold">{titre}</h3>
              <p className="mt-1 max-w-[52ch] text-ink-soft">{texte}</p>
            </div>
            <div className="md:col-span-3 md:justify-self-end">{action}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Contacts vérifiés par l'équipe, regroupés par ville, en annuaire (une courte note s'il n'y en a pas encore).
function ContactsVerifies() {
  const { data: contacts, error, loading, reload } = useApi('/urgence/contacts?pays=TG');
  if (contacts && contacts.length === 0) {
    return (
      <section className="conteneur pt-16 sm:pt-24" aria-labelledby="contacts-titre">
        <h2 id="contacts-titre" className="titre-section">
          Lieux d’aide près de chez toi
        </h2>
        <p className="intro-section mt-3 max-w-[60ch]">
          L’équipe vérifie un à un les lieux et services d’aide avant de les afficher ici. En attendant, les numéros d’urgence plus haut répondent à toute heure, et tu peux{' '}
          <Link to="/questions?type=confidentielle" className="lien">
            écrire à un·e professionnel·le
          </Link>
          .
        </p>
      </section>
    );
  }
  const villes = [...new Set((contacts ?? []).map((c) => c.ville || 'Partout au Togo'))];
  return (
    <section className="conteneur pt-16 sm:pt-24" aria-labelledby="contacts-titre">
      <h2 id="contacts-titre" className="titre-section">
        Contacts vérifiés
      </h2>
      <p className="intro-section mt-3">Des lieux et des services que l’équipe a vérifiés. Tu peux y aller ou appeler sans rendez-vous.</p>
      <div className="mt-8">
        {loading && <Chargement lignes={4} />}
        {error && <EtatErreur error={error} onRetry={reload} />}
        <div className="grid gap-12">
          {villes.map((ville) => (
            <div key={ville} className="grid gap-4 lg:grid-cols-12 lg:gap-10">
              <h3 className="flex items-center gap-2 text-[1.4rem] font-semibold lg:col-span-3">
                <MapPin size={20} className="text-ink-soft" aria-hidden="true" />
                {ville}
              </h3>
              <ul className="border-b border-line lg:col-span-9">
                {contacts
                  .filter((c) => (c.ville || 'Partout au Togo') === ville)
                  .map((c) => (
                    <li key={c.id} className="grid gap-3 border-t border-line py-5 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-8">
                      <div>
                        <p className="text-[1.12rem] font-semibold">{c.nom}</p>
                        {c.description && <p className="mt-0.5 text-[0.98rem] text-ink-soft">{c.description}</p>}
                        {c.lien && (
                          <a href={c.lien} target="_blank" rel="noreferrer" className="lien mt-1 inline-flex min-h-10 items-center gap-1.5 text-[0.95rem]">
                            Site web
                            <ExternalLink size={15} aria-hidden="true" />
                          </a>
                        )}
                      </div>
                      {c.telephone && (
                        <a href={tel(c.telephone)} className="inline-flex min-h-11 items-center gap-2 font-display text-[1.35rem] font-semibold tracking-wide text-ink hover:text-indigo">
                          <Phone size={18} aria-hidden="true" />
                          {c.telephone}
                        </a>
                      )}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// Quelques gestes simples pour tenir les prochaines minutes : une liste calme, sans ordre imposé.
function EnAttendant() {
  return (
    <section className="conteneur pt-16 sm:pt-24" aria-labelledby="attendant-titre">
      <div className="grid gap-10 rounded-(--radius-panel) bg-surface-2 p-7 sm:p-12 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <h2 id="attendant-titre" className="titre-section">
            Ce que tu peux faire en attendant
          </h2>
          <p className="mt-4 text-ink-soft">Tu n’as pas besoin de tout faire. Choisis un seul geste, celui qui te semble possible.</p>
          <p className="mt-6 text-[0.95rem] text-ink-soft">
            Dhiki n’est pas un service d’urgence. Tu t’inquiètes pour quelqu’un d’autre&nbsp;?{' '}
            <Link to="/aider-un-proche" className="lien">
              Voici comment l’aider
            </Link>
            .
          </p>
        </div>
        <ul className="lg:col-span-7">
          {EN_ATTENDANT.map(({ texte, bulle }) => (
            <li key={texte} className="flex gap-4 border-t border-line py-5 first:border-t-0 first:pt-0 last:pb-0">
              <span className="mt-2.5 size-2.5 shrink-0 rotate-45 bg-gold" aria-hidden="true" />
              <div>
                <p className="text-[1.08rem]">{texte}</p>
                {bulle && <p className="mt-3 w-fit rounded-2xl rounded-bl-md bg-surface px-4 py-2.5 font-quote text-[1.3rem] leading-snug text-ink shadow-soft">« {bulle} »</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
