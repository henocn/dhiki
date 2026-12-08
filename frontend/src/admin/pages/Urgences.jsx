import { ArrowRight, CheckCircle2, Clock, HandHeart, MessageCircle, Phone, RotateCcw, ShieldCheck, Siren, UserRound } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useToasts } from '../../components/Toasts.jsx';
import { api, messageErreur } from '../api.js';
import { BoutonCopier, Erreur, Filtres, Info, PastilleStatut, SqueletteListe, Vide, VoirPlus, VueDivisee } from '../composants.jsx';
import { useCompteurs, useTitre } from '../contextes.jsx';
import { suivantDe, useListe, useMaintenant, useParametre, useRaccourcis, useSelection, voisin } from '../hooks.js';
import { dateComplete, dateCourte, ilYa, minutesDepuis } from '../outils.js';
import { useSession } from '../session.jsx';

const FILTRES = [
  { valeur: 'a_traiter', libelle: 'À traiter' },
  { valeur: 'nouvelle', libelle: 'Nouvelles' },
  { valeur: 'en_cours', libelle: 'En cours' },
  { valeur: 'traitee', libelle: 'Traitées' },
  { valeur: 'toutes', libelle: 'Toutes' },
];

// Au-delà de ce délai sans prise en charge, une demande nouvelle est signalée en rouge.
const RETARD_MINUTES = 30;

// Indique si un statut fait partie du filtre affiché.
function correspond(filtre, statut) {
  if (filtre === 'toutes') return true;
  if (filtre === 'a_traiter') return statut === 'nouvelle' || statut === 'en_cours';
  return filtre === statut;
}

// Titre court d'une demande.
function titreDemande(u) {
  if (u.type === 'proche') return `${u.prenom || 'Une personne'} demande qu’on contacte un proche`;
  return 'Demande de contact avec un·e professionnel·le';
}

// Lien WhatsApp à partir d'un numéro (chiffres seulement).
function lienWhatsApp(numero) {
  const chiffres = (numero ?? '').replace(/[^\d]/g, '');
  return chiffres.length >= 8 ? `https://wa.me/${chiffres}` : null;
}

// Carte d'une demande dans la liste.
function CarteUrgence({ u, active, maintenant, onClick }) {
  const enRetard = u.statut === 'nouvelle' && minutesDepuis(u.creeLe, maintenant) > RETARD_MINUTES;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'true' : undefined}
      className={`w-full cursor-pointer rounded-(--radius-card) border bg-surface p-4 text-left transition-shadow hover:shadow-soft sm:p-5 ${
        active ? 'border-indigo ring-2 ring-indigo/25' : enRetard ? 'border-clay/60' : 'border-line'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PastilleStatut type="urgence" statut={u.statut} />
        <span className={`flex items-center gap-1.5 text-[0.9rem] font-semibold ${enRetard ? 'text-clay' : 'text-ink-soft'}`}>
          <Clock size={15} aria-hidden="true" />
          {enRetard ? `En attente ${ilYa(u.creeLe, maintenant).replace('il y a', 'depuis')}` : ilYa(u.creeLe, maintenant)}
        </span>
      </div>
      <p className="mt-3 font-semibold leading-snug">{titreDemande(u)}</p>
      {u.type === 'proche' && (u.procheNom || u.procheTelephone) && (
        <p className="mt-1 text-[0.93rem] text-ink-soft">
          {[u.procheNom && `${u.procheNom}${u.procheLien ? ` (${u.procheLien})` : ''}`, u.procheTelephone].filter(Boolean).join(' · ')}
        </p>
      )}
      {u.traitePar && u.statut !== 'nouvelle' && <p className="mt-2 text-[0.85rem] text-ink-faint">Prise en charge par {u.traitePar}</p>}
    </button>
  );
}

// Panneau de détail : coordonnées bien visibles et grands boutons d'action.
function DetailUrgence({ u, maintenant, changer, enCours, suivante }) {
  const whatsapp = lienWhatsApp(u.procheTelephone);
  return (
    <article className="carte grid gap-6 p-5 sm:p-7" aria-labelledby={`urgence-${u.id}`}>
      <header className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <PastilleStatut type="urgence" statut={u.statut} />
            <span className="flex items-center gap-1.5 text-[0.95rem] font-semibold text-ink-soft">
              <Clock size={16} aria-hidden="true" />
              Reçue {ilYa(u.creeLe, maintenant)}
            </span>
          </div>
          {suivante && (
            <button type="button" className="btn btn-discret btn-sm" onClick={suivante}>
              Suivante
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <h2 id={`urgence-${u.id}`} className="text-[1.55rem] font-bold sm:text-[1.8rem]">
          {titreDemande(u)}
        </h2>
      </header>

      {u.type === 'proche' ? (
        <section aria-label="Personne à contacter" className="grid gap-4 rounded-(--radius-card) bg-surface-2 p-5">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-full bg-surface text-ink-soft">
              <UserRound size={21} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[0.86rem] text-ink-soft">Personne à contacter</p>
              <p className="text-[1.15rem] font-semibold">
                {u.procheNom || 'Nom non précisé'}
                {u.procheLien && <span className="font-normal text-ink-soft"> · {u.procheLien}</span>}
              </p>
            </div>
          </div>
          {u.procheTelephone ? (
            <>
              <p className="font-display text-[clamp(1.7rem,4vw,2.2rem)] leading-none font-bold tracking-[-0.01em]">{u.procheTelephone}</p>
              <div className="flex flex-wrap gap-2">
                <a href={`tel:${u.procheTelephone.replace(/\s/g, '')}`} className="btn btn-indigo">
                  <Phone size={18} aria-hidden="true" />
                  Appeler
                </a>
                {whatsapp && (
                  <a href={whatsapp} target="_blank" rel="noreferrer" className="btn btn-contour">
                    <MessageCircle size={18} aria-hidden="true" />
                    WhatsApp
                  </a>
                )}
                <BoutonCopier texte={u.procheTelephone} libelle="Copier le numéro" className="btn btn-contour" />
              </div>
            </>
          ) : (
            <p className="text-ink-soft">Aucun numéro n’a été laissé.</p>
          )}
          {u.prenom && (
            <p className="text-[0.95rem] text-ink-soft">
              Demande faite par <strong className="text-ink">{u.prenom}</strong>.
            </p>
          )}
        </section>
      ) : (
        <section className="flex gap-3 rounded-(--radius-card) bg-surface-2 p-5">
          <ShieldCheck size={22} className="mt-0.5 shrink-0 text-palm" aria-hidden="true" />
          <p className="text-ink-soft">
            Cette personne a ouvert l’option « parler à un·e professionnel·le » sans laisser de coordonnées. Il n’y a personne à rappeler : cette demande sert surtout à suivre le besoin. Tu peux la marquer comme traitée.
          </p>
        </section>
      )}

      {u.message && (
        <section aria-label="Message">
          <p className="mb-1.5 text-[0.86rem] font-medium text-ink-soft">Son message</p>
          <blockquote className="border-l-4 border-gold pl-4 text-[1.08rem] leading-relaxed">{u.message}</blockquote>
        </section>
      )}

      <div className="grid gap-2 sm:flex sm:flex-wrap">
        {u.statut === 'nouvelle' && (
          <>
            <button type="button" className="btn btn-clay" disabled={enCours} onClick={() => changer(u, 'en_cours')}>
              <HandHeart size={19} aria-hidden="true" />
              Je m’en occupe
            </button>
            <button type="button" className="btn btn-contour" disabled={enCours} onClick={() => changer(u, 'traitee')}>
              <CheckCircle2 size={19} aria-hidden="true" />
              Marquer traitée
            </button>
          </>
        )}
        {u.statut === 'en_cours' && (
          <>
            <button type="button" className="btn btn-indigo" disabled={enCours} onClick={() => changer(u, 'traitee')}>
              <CheckCircle2 size={19} aria-hidden="true" />
              Marquer traitée
            </button>
            <button type="button" className="btn btn-discret" disabled={enCours} onClick={() => changer(u, 'nouvelle')}>
              <RotateCcw size={18} aria-hidden="true" />
              Remettre en attente
            </button>
          </>
        )}
        {u.statut === 'traitee' && (
          <button type="button" className="btn btn-contour" disabled={enCours} onClick={() => changer(u, 'en_cours')}>
            <RotateCcw size={18} aria-hidden="true" />
            Rouvrir la demande
          </button>
        )}
      </div>

      <dl className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
        <Info libelle="Reçue le">{dateComplete(u.creeLe)}</Info>
        {u.consentementLe && <Info libelle="Accord pour être contacté·e">{dateComplete(u.consentementLe)}</Info>}
        {u.traitePar && (
          <Info libelle={u.statut === 'traitee' ? 'Traitée par' : 'Prise en charge par'}>
            {u.traitePar}
            {u.traiteLe && <span className="text-ink-soft"> · {ilYa(u.traiteLe, maintenant)}</span>}
          </Info>
        )}
        <Info libelle="Données effacées automatiquement le">{dateCourte(u.expireLe)}</Info>
      </dl>
    </article>
  );
}

const MESSAGES = { en_cours: 'Tu t’en occupes', traitee: 'Marquée traitée', nouvelle: 'Remise en attente' };

// Écran des demandes d'urgence.
export default function Urgences() {
  useTitre('Urgences');
  const { utilisateur } = useSession();
  const { notifier } = useToasts();
  const compteurs = useCompteurs();
  const maintenant = useMaintenant();
  const [statut, setStatut] = useParametre('statut', 'a_traiter');
  const liste = useListe(`/urgences?statut=${statut}`);
  const [enCours, setEnCours] = useState(null);

  // Les nouvelles demandes passent devant celles déjà prises en charge (l'ordre de l'API est gardé ensuite).
  const items = liste.items ? [...liste.items].sort((a, b) => (a.statut === 'nouvelle' ? 0 : 1) - (b.statut === 'nouvelle' ? 0 : 1)) : null;
  const { courant, selectionner } = useSelection(items);

  // Applique un changement de statut tout de suite à l'écran, l'envoie, et propose « Annuler ».
  const changer = useCallback(
    async (u, nouveau, { annulation = false } = {}) => {
      const precedent = u.statut;
      setEnCours(u.id);
      const reste = correspond(statut, nouveau);
      const prochain = reste ? null : suivantDe(items, u.id);
      let remettre = null;
      if (reste) liste.remplacer({ ...u, statut: nouveau, traitePar: nouveau === 'nouvelle' ? null : utilisateur.nom, traiteLe: nouveau === 'nouvelle' ? null : new Date().toISOString() });
      else {
        remettre = liste.retirer(u.id);
        selectionner(prochain?.id ?? null);
      }
      try {
        const maj = await api.patch(`/urgences/${u.id}`, { statut: nouveau });
        if (reste) liste.remplacer(maj);
        compteurs.recharger();
        if (!annulation) {
          notifier(MESSAGES[nouveau], {
            action: {
              libelle: 'Annuler',
              faire: () => {
                if (!reste) {
                  liste.ajouter(maj);
                  selectionner(u.id);
                }
                changer(maj, precedent, { annulation: true });
              },
            },
          });
        }
      } catch (erreur) {
        if (remettre) remettre();
        else liste.remplacer(u);
        notifier(messageErreur(erreur), { erreur: true });
        if (erreur.code === 'NOT_FOUND') liste.recharger();
      } finally {
        setEnCours(null);
      }
    },
    [statut, items, liste, selectionner, utilisateur.nom, compteurs, notifier],
  );

  useRaccourcis({
    j: () => items?.length && selectionner(voisin(items, courant?.id, 1)?.id),
    k: () => items?.length && selectionner(voisin(items, courant?.id, -1)?.id),
    Enter: () => !courant && items?.length && selectionner(items[0].id),
    Escape: () => selectionner(null),
  });

  const suivante = courant ? suivantDe(items, courant.id) : null;
  const suiteDirecte = suivante && items.indexOf(suivante) > items.indexOf(courant) ? () => selectionner(suivante.id) : null;

  const contenuListe =
    liste.items === null ? (
      liste.erreur ? (
        <Erreur erreur={liste.erreur} onReessayer={liste.recharger} />
      ) : (
        <SqueletteListe lignes={4} hauteur="h-28" />
      )
    ) : items.length === 0 ? (
      <Vide
        icone={statut === 'a_traiter' || statut === 'nouvelle' ? CheckCircle2 : Siren}
        titre={statut === 'a_traiter' || statut === 'nouvelle' ? 'Aucune urgence en attente' : 'Aucune demande ici'}
        texte={statut === 'a_traiter' ? 'Tout est traité. Les nouvelles demandes apparaîtront ici dès qu’elles arrivent.' : 'Change de filtre pour voir les autres demandes.'}
      />
    ) : (
      <div className="grid gap-3">
        <ul className="grid gap-3">
          {items.map((u) => (
            <li key={u.id}>
              <CarteUrgence u={u} active={courant?.id === u.id} maintenant={maintenant} onClick={() => selectionner(u.id)} />
            </li>
          ))}
        </ul>
        <VoirPlus liste={liste} mot="demande" />
      </div>
    );

  return (
    <div>
      <div className="mb-5 grid gap-3">
        <p className="max-w-[62ch] text-ink-soft">Les demandes d’aide envoyées depuis le bouton « J’ai besoin d’aide ». Rappelle au plus vite, puis marque la demande comme traitée.</p>
        <Filtres label="Filtrer les demandes" options={FILTRES} valeur={statut} onChange={setStatut} />
      </div>
      <VueDivisee
        liste={contenuListe}
        detail={courant && <DetailUrgence u={courant} maintenant={maintenant} changer={changer} enCours={enCours === courant.id} suivante={suiteDirecte} />}
        onFermer={() => selectionner(null)}
        vide={
          items?.length ? (
            <div className="hidden rounded-(--radius-card) border border-dashed border-line p-10 text-center text-ink-soft lg:block">Choisis une demande pour voir le détail.</div>
          ) : null
        }
      />
    </div>
  );
}
