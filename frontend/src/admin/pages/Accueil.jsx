import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { requete } from '../api.js';
import { Erreur, SqueletteListe } from '../composants.jsx';
import { useCompteurs, useTitre } from '../contextes.jsx';
import { useMaintenant } from '../hooks.js';
import { BASE, chiffre, duree, ilYa, minutesDepuis, pluriel, prenom } from '../outils.js';
import { useSession } from '../session.jsx';

// « Bonjour » ou « Bonsoir » selon l'heure à Lomé.
function salutation() {
  const heure = Number(new Intl.DateTimeFormat('fr-FR', { hour: 'numeric', hour12: false, timeZone: 'Africa/Lome' }).format(new Date()));
  return heure >= 18 || heure < 4 ? 'Bonsoir' : 'Bonjour';
}

// Phrase de résumé : « 3 urgences et 5 questions t'attendent. »
function resume(a) {
  const morceaux = [];
  if (a.urgencesNouvelles) morceaux.push(pluriel(a.urgencesNouvelles, 'urgence'));
  const questions = (a.questionsConfidentiellesSansReponse ?? 0) + (a.questionsPubliquesAModerer ?? 0);
  if (questions) morceaux.push(pluriel(questions, 'question'));
  if (a.temoignagesAModerer) morceaux.push(pluriel(a.temoignagesAModerer, 'témoignage'));
  if (morceaux.length === 0) return null;
  const liste = morceaux.length > 1 ? `${morceaux.slice(0, -1).join(', ')} et ${morceaux.at(-1)}` : morceaux[0];
  const total = (a.urgencesNouvelles ?? 0) + questions + (a.temoignagesAModerer ?? 0);
  return `${liste} ${total > 1 ? 't’attendent' : 't’attend'}.`;
}

// Une case de la rangée de chiffres : un nombre, un mot, et au besoin une courte précision.
function Chiffre({ to, nombre, singulier, pluriel: plurielForme, note, urgent = false }) {
  const actif = nombre > 0;
  return (
    <Link to={to} className="group block bg-paper px-5 py-4 transition-colors hover:bg-surface-2">
      <span className={`font-display text-[2.3rem] leading-none font-semibold tabular-nums ${actif ? (urgent ? 'text-clay' : 'text-ink') : 'text-ink-faint'}`}>{nombre}</span>
      <span className="mt-1 block text-[0.95rem] text-ink-soft group-hover:text-ink">{nombre > 1 ? plurielForme : singulier}</span>
      {note && <span className={`block text-[0.8rem] ${urgent ? 'font-semibold text-clay' : 'text-ink-faint'}`}>{note}</span>}
    </Link>
  );
}

// Type d'élément « à faire » : libellé court et couleur de la pastille.
const TYPES = {
  urgence: { libelle: 'Urgence', couleur: 'bg-clay' },
  confidentielle: { libelle: 'Confidentielle', couleur: 'bg-indigo' },
  publique: { libelle: 'Publique', couleur: 'bg-gold' },
  temoignage: { libelle: 'Témoignage', couleur: 'bg-palm' },
};

// Charge les plus anciens éléments en attente de chaque file visible, et les mélange par priorité.
function useAFaire(peut, cle) {
  const [etat, setEtat] = useState({ items: null, erreur: null });
  useEffect(() => {
    let actif = true;
    const sources = [];
    if (peut('urgences')) sources.push(['urgence', '/urgences?statut=a_traiter&parPage=6']);
    if (peut('questions_confidentielles')) sources.push(['confidentielle', '/questions/confidentielles?statut=a_traiter&parPage=6']);
    if (peut('questions_publiques')) sources.push(['publique', '/questions/publiques?statut=en_attente&parPage=6']);
    if (peut('temoignages')) sources.push(['temoignage', '/temoignages?statut=brouillon&parPage=6']);
    Promise.allSettled(sources.map(([, chemin]) => requete(chemin))).then((resultats) => {
      if (!actif) return;
      const items = [];
      resultats.forEach((r, i) => {
        if (r.status === 'fulfilled') r.value.data.forEach((x) => items.push({ ...x, sorte: sources[i][0] }));
      });
      const echec = resultats.find((r) => r.status === 'rejected');
      // Les urgences nouvelles passent devant ; ensuite, le plus ancien d'abord.
      const rang = (x) => (x.sorte === 'urgence' && x.statut === 'nouvelle' ? 0 : 1);
      items.sort((a, b) => rang(a) - rang(b) || new Date(a.creeLe) - new Date(b.creeLe));
      setEtat({ items: items.slice(0, 7), erreur: items.length === 0 && echec ? echec.reason : null });
    });
    return () => {
      actif = false;
    };
  }, [peut, cle]);
  return etat;
}

// Lien et extrait d'un élément « à faire ».
function decrire(x) {
  switch (x.sorte) {
    case 'urgence':
      return {
        lien: `${BASE}/urgences?id=${x.id}`,
        texte: x.type === 'proche' ? `${x.prenom ?? 'Une personne'} demande qu’on contacte ${x.procheNom ?? 'un proche'}` : 'Quelqu’un a demandé à parler à un·e professionnel·le',
      };
    case 'confidentielle':
      return { lien: `${BASE}/questions/confidentielles?id=${x.id}`, texte: x.contenu };
    case 'publique':
      return { lien: `${BASE}/questions/publiques?id=${x.id}`, texte: x.contenu };
    default:
      return { lien: `${BASE}/temoignages`, texte: x.citation };
  }
}

// Accueil : ce qui attend l'équipe, en un coup d'œil.
export default function Accueil() {
  useTitre('Accueil');
  const { utilisateur, peut } = useSession();
  const { donnees, erreur, chargement, recharger } = useCompteurs();
  const maintenant = useMaintenant();
  const a = donnees?.aFaire ?? {};
  const cle = useMemo(() => JSON.stringify(donnees?.aFaire ?? null), [donnees]);
  const aFaire = useAFaire(peut, cle);

  useEffect(() => {
    recharger();
  }, [recharger]);

  if (!donnees && chargement) return <SqueletteListe lignes={4} hauteur="h-32" />;
  if (!donnees && erreur) return <Erreur erreur={erreur} onReessayer={recharger} />;

  const phrase = resume(a);
  const c = donnees.chiffres ?? {};
  const semaine = [
    { valeur: c.questionsRecues7j, libelle: 'Questions reçues' },
    { valeur: c.reponsesEnvoyees7j, libelle: 'Réponses envoyées' },
    { valeur: c.articlesPublies, libelle: 'Articles en ligne', note: true },
    { valeur: c.lecturesTotales, libelle: 'Lectures', note: true },
  ].filter((x) => x.valeur != null);

  return (
    <div className="grid max-w-[1080px] gap-10">
      <section aria-labelledby="salut">
        <p id="salut" className="text-[1.15rem] text-ink-soft">{phrase ?? 'Rien à traiter pour l’instant, tout est à jour.'}</p>
      </section>

      <section aria-label="À traiter" className="grid grid-cols-2 gap-px border-y border-line bg-line lg:grid-cols-4">
        {a.urgencesNouvelles != null && (
          <Chiffre to={`${BASE}/urgences`} nombre={a.urgencesNouvelles} singulier="urgence" pluriel="urgences" note={a.urgencesNouvelles ? 'à rappeler vite' : null} urgent={a.urgencesNouvelles > 0} />
        )}
        {a.questionsConfidentiellesSansReponse != null && (
          <Chiffre
            to={`${BASE}/questions/confidentielles`}
            nombre={a.questionsConfidentiellesSansReponse}
            singulier="question confidentielle"
            pluriel="questions confidentielles"
            note={a.plusAncienneConfidentielleHeures != null ? `depuis ${duree(a.plusAncienneConfidentielleHeures)}` : null}
            urgent={a.plusAncienneConfidentielleHeures > 48}
          />
        )}
        {a.questionsPubliquesAModerer != null && <Chiffre to={`${BASE}/questions/publiques`} nombre={a.questionsPubliquesAModerer} singulier="question publique" pluriel="questions publiques" />}
        {a.temoignagesAModerer != null && <Chiffre to={`${BASE}/temoignages`} nombre={a.temoignagesAModerer} singulier="témoignage à relire" pluriel="témoignages à relire" />}
      </section>

      <div className="grid gap-10 lg:grid-cols-[1fr_280px] lg:gap-14">
        <section aria-labelledby="titre-a-faire">
          <h2 id="titre-a-faire" className="mb-2 text-[1.1rem] font-semibold">
            À faire maintenant
          </h2>
          {aFaire.items === null ? (
            <SqueletteListe lignes={3} hauteur="h-14" />
          ) : aFaire.erreur ? (
            <Erreur erreur={aFaire.erreur} onReessayer={recharger} />
          ) : aFaire.items.length === 0 ? (
            <p className="border-t border-line py-6 text-ink-soft">Rien à traiter. Les nouvelles demandes apparaîtront ici.</p>
          ) : (
            <ul className="border-t border-line">
              {aFaire.items.map((x) => {
                const t = TYPES[x.sorte];
                const { lien, texte } = decrire(x);
                const enRetard = x.sorte === 'urgence' && x.statut === 'nouvelle' && minutesDepuis(x.creeLe, maintenant) > 30;
                return (
                  <li key={`${x.sorte}-${x.id}`} className="border-b border-line">
                    <Link to={lien} className="group grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 py-3 sm:grid-cols-[9.5rem_1fr_auto] sm:items-baseline">
                      <span className="flex items-center gap-2 text-[0.85rem] text-ink-soft">
                        <span className={`size-2 shrink-0 ${t.couleur}`} aria-hidden="true" />
                        {t.libelle}
                        {x.sorte === 'urgence' && x.statut === 'en_cours' && <span className="text-ink-faint">· en cours</span>}
                      </span>
                      <span className={`text-right text-[0.85rem] whitespace-nowrap sm:order-last ${enRetard ? 'font-semibold text-clay' : 'text-ink-faint'}`}>{ilYa(x.creeLe, maintenant)}</span>
                      <span className="col-span-2 line-clamp-1 text-ink group-hover:underline group-hover:decoration-line group-hover:underline-offset-4 sm:col-span-1">{texte}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {semaine.length > 0 && (
          <section aria-labelledby="titre-chiffres">
            <h2 id="titre-chiffres" className="mb-2 text-[1.1rem] font-semibold">
              Ces 7 derniers jours
            </h2>
            <dl className="border-t border-line">
              {semaine.map((x) => (
                <div key={x.libelle} className="flex items-baseline gap-2 border-b border-line py-2.5">
                  <dt className="text-[0.95rem] text-ink-soft">
                    {x.libelle}
                    {x.note && <span className="text-ink-faint">*</span>}
                  </dt>
                  <dd className="ml-auto font-display text-[1.15rem] font-semibold tabular-nums">{chiffre(x.valeur)}</dd>
                </div>
              ))}
            </dl>
            {semaine.some((x) => x.note) && <p className="mt-2 text-[0.8rem] text-ink-faint">* depuis le lancement</p>}
          </section>
        )}
      </div>
    </div>
  );
}
