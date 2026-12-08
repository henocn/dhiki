import { ArrowRight, BookOpen, Inbox, Lock, MessageCircle, PartyPopper, Quote, Send, Siren, TrendingUp } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { requete } from '../api.js';
import { Avatar, Erreur, Pastille, SqueletteListe, Vide } from '../composants.jsx';
import { useCompteurs, useTitre } from '../contextes.jsx';
import { useMaintenant } from '../hooks.js';
import { BASE, chiffre, duree, ilYa, lienActivite, minutesDepuis, phraseActivite, pluriel, prenom } from '../outils.js';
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

// Grande carte de compteur, cliquable vers la liste filtrée.
function CarteCompteur({ to, icone: Icone, nombre, libelle, detail, urgent = false }) {
  const actif = nombre > 0;
  const style = urgent && actif ? 'bg-clay text-on-clay border-transparent' : 'bg-surface border-line';
  return (
    <Link to={to} className={`group flex min-h-[150px] flex-col justify-between gap-4 rounded-(--radius-card) border p-5 transition-shadow hover:shadow-lift ${style}`}>
      <div className="flex items-start justify-between gap-3">
        <span className={`flex size-11 items-center justify-center rounded-full ${urgent && actif ? 'bg-white/15' : urgent ? 'bg-clay-tint text-clay' : 'bg-indigo-tint text-indigo'}`}>
          <Icone size={21} aria-hidden="true" />
        </span>
        <ArrowRight size={20} aria-hidden="true" className="opacity-50 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" />
      </div>
      <div>
        <p className={`font-display text-[2.6rem] leading-none font-semibold tabular-nums ${urgent && actif ? 'text-on-clay' : actif ? 'text-ink' : 'text-ink-faint'}`}>{nombre}</p>
        <p className="mt-1.5 font-semibold">{libelle}</p>
        {detail && <p className={`min-h-[2.6em] text-[0.88rem] ${urgent && actif ? 'opacity-85' : 'text-ink-soft'}`}>{detail}</p>}
      </div>
    </Link>
  );
}

const TYPES = {
  urgence: { icone: Siren, libelle: 'Urgence', ton: 'clay' },
  confidentielle: { icone: Lock, libelle: 'Question confidentielle', ton: 'indigo' },
  publique: { icone: MessageCircle, libelle: 'Question publique', ton: 'gold' },
  temoignage: { icone: Quote, libelle: 'Témoignage', ton: 'palm' },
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
  const chiffres = [
    { valeur: c.questionsRecues7j, libelle: 'questions reçues', icone: Inbox },
    { valeur: c.reponsesEnvoyees7j, libelle: 'réponses envoyées', icone: Send },
    { valeur: c.articlesPublies, libelle: 'articles en ligne', icone: BookOpen },
    { valeur: c.lecturesTotales, libelle: 'lectures au total', icone: TrendingUp },
  ].filter((x) => x.valeur != null);

  return (
    <div className="grid gap-8">
      <section aria-labelledby="salut">
        <h2 id="salut" className="text-[clamp(1.8rem,3.2vw,2.5rem)] font-bold">
          {salutation()} {prenom(utilisateur.nom)}
        </h2>
        <p className="mt-1.5 text-[1.1rem] text-ink-soft">{phrase ?? 'Rien à traiter pour l’instant : tout est à jour.'}</p>
      </section>

      <section aria-label="À traiter" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {a.urgencesNouvelles != null && (
          <CarteCompteur to={`${BASE}/urgences`} icone={Siren} nombre={a.urgencesNouvelles} libelle={a.urgencesNouvelles > 1 ? 'urgences nouvelles' : 'urgence nouvelle'} detail={a.urgencesNouvelles ? 'À rappeler au plus vite' : 'Aucune demande en attente'} urgent />
        )}
        {a.questionsConfidentiellesSansReponse != null && (
          <CarteCompteur
            to={`${BASE}/questions/confidentielles`}
            icone={Lock}
            nombre={a.questionsConfidentiellesSansReponse}
            libelle="questions confidentielles"
            detail={a.plusAncienneConfidentielleHeures != null ? `La plus ancienne attend depuis ${duree(a.plusAncienneConfidentielleHeures)}` : 'Toutes ont une réponse'}
          />
        )}
        {a.questionsPubliquesAModerer != null && (
          <CarteCompteur to={`${BASE}/questions/publiques`} icone={MessageCircle} nombre={a.questionsPubliquesAModerer} libelle="questions publiques" detail="En attente de modération" />
        )}
        {a.temoignagesAModerer != null && <CarteCompteur to={`${BASE}/temoignages`} icone={Quote} nombre={a.temoignagesAModerer} libelle="témoignages" detail="À relire avant publication" />}
      </section>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <section aria-labelledby="titre-a-faire">
          <h2 id="titre-a-faire" className="mb-3 text-[1.35rem] font-bold">
            À faire maintenant
          </h2>
          {aFaire.items === null ? (
            <SqueletteListe lignes={3} hauteur="h-20" />
          ) : aFaire.erreur ? (
            <Erreur erreur={aFaire.erreur} onReessayer={recharger} />
          ) : aFaire.items.length === 0 ? (
            <Vide icone={PartyPopper} titre="Rien à traiter, tout est à jour" texte="Bravo à toute l’équipe. Les nouvelles demandes apparaîtront ici dès qu’elles arrivent." />
          ) : (
            <ul className="carte divide-y divide-line overflow-hidden">
              {aFaire.items.map((x) => {
                const t = TYPES[x.sorte];
                const { lien, texte } = decrire(x);
                const enRetard = x.sorte === 'urgence' && x.statut === 'nouvelle' && minutesDepuis(x.creeLe, maintenant) > 30;
                return (
                  <li key={`${x.sorte}-${x.id}`}>
                    <Link to={lien} className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-surface-2 sm:px-5">
                      <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${x.sorte === 'urgence' ? 'bg-clay-tint text-clay' : 'bg-surface-2 text-ink-soft'}`}>
                        <t.icone size={19} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.85rem]">
                          <span className="font-semibold text-ink-soft">{t.libelle}</span>
                          <span className={enRetard ? 'font-semibold text-clay' : 'text-ink-faint'}>{ilYa(x.creeLe, maintenant)}</span>
                          {x.sorte === 'urgence' && x.statut === 'en_cours' && <Pastille ton="indigo">En cours</Pastille>}
                        </span>
                        <span className="mt-0.5 line-clamp-1 block font-medium">{texte}</span>
                      </span>
                      <ArrowRight size={18} aria-hidden="true" className="shrink-0 text-ink-faint" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="grid content-start gap-8">
          {chiffres.length > 0 && (
            <section aria-labelledby="titre-chiffres">
              <h2 id="titre-chiffres" className="mb-3 text-[1.35rem] font-bold">
                Ces 7 derniers jours
              </h2>
              <dl className="grid grid-cols-2 gap-3">
                {chiffres.map((x) => (
                  <div key={x.libelle} className="carte p-4">
                    <dt className="flex items-center gap-1.5 text-[0.86rem] text-ink-soft">
                      <x.icone size={15} aria-hidden="true" />
                      {x.libelle}
                    </dt>
                    <dd className="mt-1 font-display text-[1.7rem] leading-none font-bold">{chiffre(x.valeur)}</dd>
                  </div>
                ))}
              </dl>
              {(c.articlesPublies != null || c.lecturesTotales != null) && <p className="mt-2 text-[0.82rem] text-ink-faint">Articles et lectures : depuis le début.</p>}
            </section>
          )}

          <section aria-labelledby="titre-activite">
            <h2 id="titre-activite" className="mb-3 text-[1.35rem] font-bold">
              Activité récente
            </h2>
            {donnees.activite?.length ? (
              <ol className="grid gap-1">
                {donnees.activite.map((x, i) => {
                  const lien = lienActivite(x);
                  const contenu = (
                    <>
                      <Avatar nom={x.auteur ?? '?'} taille="size-8" className="text-[0.75rem]" />
                      <span className="min-w-0 text-[0.94rem] leading-snug">
                        <strong className="font-semibold">{x.auteur ?? 'Un compte supprimé'}</strong> {phraseActivite(x)}
                        <span className="block text-[0.82rem] text-ink-faint">{ilYa(x.creeLe, maintenant)}</span>
                      </span>
                    </>
                  );
                  return (
                    <li key={`${x.creeLe}-${i}`}>
                      {lien ? (
                        <Link to={lien} className="flex items-start gap-3 rounded-xl p-2 transition-colors hover:bg-surface-2">
                          {contenu}
                        </Link>
                      ) : (
                        <div className="flex items-start gap-3 p-2">{contenu}</div>
                      )}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-ink-soft">Pas encore d’activité. Les actions de l’équipe s’afficheront ici.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
