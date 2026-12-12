import { useEffect, useState } from 'react';
import { LienRetour } from '../ui.jsx';

/*
 * Briques des pages de texte (À propos, Confidentialité, Mentions légales, Naviguer en sécurité, Aider un·e proche) :
 * en-tête éditorial, chiffres « en bref », sommaire collant (grand écran) et champ « à compléter ».
 */

/*
 * En-tête d'une page de texte : retour, titre sur toute la largeur, puis l'introduction et,
 * décalé à droite, un contenu libre (aside). `visuel` se place sous le tout, sur toute la largeur.
 */
export function EnTetePage({ titre, intro, maj, aside, visuel, children }) {
  return (
    <header className="section-suite pt-3 sm:pt-6">
      <div className="conteneur">
        <LienRetour />
        <h1 className="titre-page mt-2 max-w-[19ch] sm:mt-4">{titre}</h1>
        <div className={`mt-4 grid gap-8 ${aside ? 'lg:grid-cols-12 lg:items-start lg:gap-12' : ''}`}>
          <div className={aside ? 'lg:col-span-6' : ''}>
            {intro && <p className="intro-section">{intro}</p>}
            {maj && <p className="mt-3 text-[0.92rem] text-ink-soft">{maj}</p>}
            {children}
          </div>
          {aside && <div className="lg:col-span-5 lg:col-start-8 lg:-mt-2">{aside}</div>}
        </div>
      </div>
      {visuel && <div className="mt-9 sm:mt-12">{visuel}</div>}
    </header>
  );
}

// Filets d'une case selon sa place : deux colonnes (mobile, tablette) ou quatre (ordinateur).
function filetsCase(i) {
  return [
    i > 1 && 'border-t lg:border-t-0',
    i % 2 === 1 ? 'border-l pl-4 sm:pl-7' : 'pr-4 sm:pr-7',
    i > 0 && 'lg:border-l lg:pl-7',
    i < 3 && 'lg:pr-7',
  ]
    .filter(Boolean)
    .join(' ');
}

// L'essentiel en grands chiffres, séparés par des filets : à lire avant les détails.
export function CartesResume({ titre = 'En bref', elements }) {
  return (
    <section className="conteneur section-suite" aria-label={titre}>
      <ul className="grid grid-cols-2 border-y border-line lg:grid-cols-4">
        {elements.map(({ chiffre, unite, titre: t, texte }, i) => (
          <li key={t} className={`grid content-start gap-2 border-line py-5 sm:py-6 ${filetsCase(i)}`}>
            <p className="font-display leading-none font-semibold text-ink">
              <span className="text-[2.2rem] tracking-tight sm:text-[2.9rem]">{chiffre}</span>
              {unite && <span className="ml-1.5 text-[1rem] text-ink-soft">{unite}</span>}
              <span className="mt-2 block text-[1rem] leading-tight sm:text-[1.0625rem]">{t}</span>
            </p>
            <p className="text-[0.9rem] text-ink-soft sm:text-[0.95rem]">{texte}</p>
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
    <div className="conteneur grid gap-10 lg:grid-cols-[240px_1fr] lg:gap-16">
      <nav aria-label="Sommaire" className="hidden lg:sticky lg:top-[calc(var(--hauteur-entete)+32px)] lg:block lg:self-start">
        <p className="mb-3 text-[0.9rem] font-semibold text-ink-soft">Sommaire</p>
        <ol className="grid gap-0.5 border-l border-line">
          {sections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                aria-current={actif === s.id ? 'true' : undefined}
                className={`-ml-px flex min-h-9 items-center border-l-2 py-1.5 pl-4 text-[0.95rem] leading-snug transition-colors ${
                  actif === s.id ? 'border-indigo font-semibold text-ink' : 'border-transparent text-ink-soft hover:text-ink'
                }`}
              >
                {s.titre}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="grid min-w-0 gap-11 sm:gap-12">{children}</div>
    </div>
  );
}

// Une section de texte long, avec son ancre.
export function SectionTexte({ id, titre, children }) {
  return (
    <section id={id} className="scroll-mt-8" aria-labelledby={`${id}-titre`}>
      <h2 id={`${id}-titre`} className="titre-section">
        {titre}
      </h2>
      <div className="texte-long mt-4 text-[1.0625rem] leading-[1.7]">{children}</div>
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
