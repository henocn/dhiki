import { useEffect, useState } from 'react';
import { LienRetour } from '../ui.jsx';

/*
 * Briques des pages de texte (À propos, Confidentialité, Mentions légales, Naviguer en sécurité, Aider un·e proche) :
 * en-tête éditorial, chiffres « en bref », sommaire collant et champ « à compléter ».
 */

/*
 * En-tête d'une page de texte : retour, titre sur toute la largeur, puis l'introduction et,
 * décalé à droite, un contenu libre (aside). `visuel` se place sous le tout, sur toute la largeur.
 */
export function EnTetePage({ titre, intro, maj, aside, visuel, children }) {
  return (
    <header className="pt-6 pb-12 sm:pt-8 sm:pb-16">
      <div className="conteneur">
        <LienRetour />
        <h1 className="mt-8 max-w-[19ch] text-[clamp(2.4rem,5.4vw,4.1rem)] leading-[1.04] font-semibold tracking-[-0.022em]">{titre}</h1>
        <div className={`mt-7 grid gap-10 ${aside ? 'lg:grid-cols-12 lg:items-start lg:gap-12' : ''}`}>
          <div className={aside ? 'lg:col-span-6' : ''}>
            {intro && <p className="intro-section">{intro}</p>}
            {maj && <p className="mt-4 text-[0.92rem] text-ink-soft">{maj}</p>}
            {children}
          </div>
          {aside && <div className="lg:col-span-5 lg:col-start-8 lg:-mt-4">{aside}</div>}
        </div>
      </div>
      {visuel && <div className="mt-12 sm:mt-16">{visuel}</div>}
    </header>
  );
}

// Filets d'une case selon sa place : une colonne (mobile), deux (tablette) ou quatre (ordinateur).
function filetsCase(i) {
  return [
    i > 0 && 'border-t',
    i === 1 && 'sm:border-t-0',
    i % 2 === 1 ? 'sm:border-l sm:pl-7' : 'sm:pr-7',
    i > 1 && 'lg:border-t-0',
    i > 0 && 'lg:border-l lg:pl-7',
    i < 3 && 'lg:pr-7',
  ]
    .filter(Boolean)
    .join(' ');
}

// L'essentiel en grands chiffres, séparés par des filets : à lire avant les détails.
export function CartesResume({ titre = 'En bref', elements }) {
  return (
    <section className="conteneur" aria-label={titre}>
      <ul className="grid border-y border-line sm:grid-cols-2 lg:grid-cols-4">
        {elements.map(({ chiffre, unite, titre: t, texte }, i) => (
          <li key={t} className={`grid content-start gap-2 border-line py-7 ${filetsCase(i)}`}>
            <p className="font-display leading-none font-semibold text-ink">
              <span className="text-[clamp(3.2rem,5vw,4.2rem)] tracking-tight">{chiffre}</span>
              {unite && <span className="ml-1.5 text-[1.1rem] text-ink-soft">{unite}</span>}
              <span className="mt-3 block text-[1.2rem] leading-tight">{t}</span>
            </p>
            <p className="text-[0.98rem] text-ink-soft">{texte}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Mise en page « sommaire + texte » : le sommaire reste visible sur grand écran et suit la lecture.
export function CorpsAvecSommaire({ sections, children }) {
  const [actif, setActif] = useState(sections[0]?.id);

  useEffect(() => {
    // Repère la section en cours de lecture.
    const observateur = new IntersectionObserver((entrees) => entrees.forEach((e) => e.isIntersecting && setActif(e.target.id)), { rootMargin: '-30% 0px -65% 0px' });
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observateur.observe(el);
    });
    return () => observateur.disconnect();
  }, [sections]);

  return (
    <div className="conteneur grid gap-10 pt-14 sm:pt-20 lg:grid-cols-[260px_1fr] lg:gap-16">
      <nav aria-label="Sommaire" className="lg:sticky lg:top-[calc(var(--hauteur-entete)+32px)] lg:self-start">
        <p className="mb-3 font-display text-[1.05rem] font-bold">Sommaire</p>
        <ol className="grid gap-0.5 border-l border-line">
          {sections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                aria-current={actif === s.id ? 'true' : undefined}
                className={`-ml-px flex min-h-10 items-center border-l-2 py-1.5 pl-4 text-[0.96rem] transition-colors ${
                  actif === s.id ? 'border-indigo font-semibold text-ink' : 'border-transparent text-ink-soft hover:text-ink'
                }`}
              >
                {s.titre}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="grid min-w-0 gap-14">{children}</div>
    </div>
  );
}

// Une section de texte long, avec son ancre.
export function SectionTexte({ id, titre, children }) {
  return (
    <section id={id} className="scroll-mt-8" aria-labelledby={`${id}-titre`}>
      <h2 id={`${id}-titre`} className="text-[clamp(1.6rem,2.8vw,2.1rem)] font-bold">
        {titre}
      </h2>
      <div className="texte-long mt-5">{children}</div>
    </section>
  );
}

// Affiche une valeur, ou une pastille « à compléter » si c'est encore un espace réservé entre crochets.
export function ACompleter({ valeur }) {
  if (typeof valeur !== 'string' || !/^\[.*\]$/.test(valeur.trim())) return <>{valeur}</>;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-dashed border-ink-faint px-3 py-1 align-middle text-[0.95em] text-ink-soft">
      {valeur.trim().slice(1, -1)}
      <span className="rounded-full bg-gold-tint px-2 py-0.5 text-[0.78rem] font-semibold text-ink">à compléter</span>
    </span>
  );
}
