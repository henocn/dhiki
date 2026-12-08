import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useToasts } from '../components/Toasts.jsx';
import { api, messageErreur } from './api.js';

/* ───────────── Actions annulables ───────────── */

/*
 * Plutôt qu'une fenêtre « Es-tu sûre ? », l'action est appliquée tout de suite à l'écran
 * et envoyée au serveur quelques secondes plus tard : « Annuler » dans la notification l'efface.
 * Les actions en attente partent immédiatement si l'on recharge une liste ou quitte la page.
 */

const AnnulableContext = createContext(null);
const DELAI = 6000;

// Fournit lancer() / vider() aux pages du back-office.
export function AnnulableProvider({ children }) {
  const { notifier, retirer } = useToasts();
  const attente = useRef(new Map());
  const compteur = useRef(0);

  // Envoie une action en attente au serveur ; en cas d'échec, l'écran est remis en état.
  const executer = useCallback(
    async (id, options) => {
      const tache = attente.current.get(id);
      if (!tache) return;
      attente.current.delete(id);
      clearTimeout(tache.minuteur);
      try {
        await tache.executer(options);
        tache.apres?.();
      } catch (erreur) {
        tache.annuler?.();
        tache.echec?.(erreur);
        notifier(messageErreur(erreur), { erreur: true });
      }
    },
    [notifier],
  );

  // Lance une action annulable : { message, executer(options), annuler(), apres(), echec(erreur) }.
  const lancer = useCallback(
    ({ message, executer: envoyer, annuler, apres, echec, delai = DELAI }) => {
      const id = ++compteur.current;
      const toastId = notifier(message, {
        duree: delai,
        action: {
          libelle: 'Annuler',
          faire: () => {
            const tache = attente.current.get(id);
            if (!tache) return;
            clearTimeout(tache.minuteur);
            attente.current.delete(id);
            annuler?.();
          },
        },
      });
      const minuteur = setTimeout(() => executer(id), delai);
      attente.current.set(id, { minuteur, executer: envoyer, annuler, apres, echec, toastId });
    },
    [executer, notifier],
  );

  // Envoie immédiatement toutes les actions en attente (avant un rechargement ou un départ).
  const vider = useCallback(
    (options) =>
      Promise.all(
        [...attente.current.entries()].map(([id, tache]) => {
          retirer(tache.toastId);
          return executer(id, options);
        }),
      ),
    [executer, retirer],
  );

  useEffect(() => {
    // keepalive : la requête part même si l'onglet se ferme.
    const surDepart = () => vider({ keepalive: true });
    window.addEventListener('pagehide', surDepart);
    return () => {
      window.removeEventListener('pagehide', surDepart);
      vider();
    };
  }, [vider]);

  const valeur = useMemo(() => ({ lancer, vider }), [lancer, vider]);
  return <AnnulableContext.Provider value={valeur}>{children}</AnnulableContext.Provider>;
}

// Accède à lancer() / vider().
export function useActionAnnulable() {
  const contexte = useContext(AnnulableContext);
  if (!contexte) throw new Error('useActionAnnulable doit être utilisé dans <AnnulableProvider>.');
  return contexte;
}

/* ───────────── Compteurs (tableau de bord) ───────────── */

const CompteursContext = createContext(null);
const INTERVALLE = 60_000;

// Charge le tableau de bord et le rafraîchit chaque minute quand l'onglet est visible.
export function CompteursProvider({ children }) {
  const [etat, setEtat] = useState({ donnees: null, erreur: null, chargement: true });

  // Recharge les compteurs (après une action, ou périodiquement).
  const recharger = useCallback(async () => {
    try {
      const donnees = await api.get('/tableau-de-bord');
      setEtat({ donnees, erreur: null, chargement: false });
    } catch (erreur) {
      setEtat((s) => ({ ...s, erreur, chargement: false }));
    }
  }, []);

  useEffect(() => {
    recharger();
    const minuteur = setInterval(() => {
      if (document.visibilityState === 'visible') recharger();
    }, INTERVALLE);
    const surRetour = () => document.visibilityState === 'visible' && recharger();
    document.addEventListener('visibilitychange', surRetour);
    return () => {
      clearInterval(minuteur);
      document.removeEventListener('visibilitychange', surRetour);
    };
  }, [recharger]);

  const valeur = useMemo(() => ({ ...etat, aFaire: etat.donnees?.aFaire ?? {}, recharger }), [etat, recharger]);
  return <CompteursContext.Provider value={valeur}>{children}</CompteursContext.Provider>;
}

// Accède aux compteurs du tableau de bord.
export function useCompteurs() {
  return useContext(CompteursContext) ?? { donnees: null, aFaire: {}, erreur: null, chargement: false, recharger: () => {} };
}

/* ───────────── Titre de page ───────────── */

const TitreContext = createContext({ titre: '', setTitre: () => {} });

// Garde le titre de la page courante pour la barre du haut.
export function TitreProvider({ children }) {
  const [titre, setTitre] = useState('');
  const valeur = useMemo(() => ({ titre, setTitre }), [titre]);
  return <TitreContext.Provider value={valeur}>{children}</TitreContext.Provider>;
}

// Déclare le titre de la page (barre du haut + onglet du navigateur).
export function useTitre(titre) {
  const { setTitre } = useContext(TitreContext);
  useEffect(() => {
    setTitre(titre);
    document.title = `${titre} · DHIKI Admin`;
  }, [titre, setTitre]);
}

// Lit le titre de la page courante.
export function useTitreCourant() {
  return useContext(TitreContext).titre;
}
