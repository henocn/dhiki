import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { requete } from './api.js';
import { useActionAnnulable } from './contextes.jsx';

// Heure courante, rafraîchie régulièrement (pour les « il y a 12 min » qui avancent tout seuls).
export function useMaintenant(intervalle = 30_000) {
  const [maintenant, setMaintenant] = useState(() => Date.now());
  useEffect(() => {
    const minuteur = setInterval(() => setMaintenant(Date.now()), intervalle);
    return () => clearInterval(minuteur);
  }, [intervalle]);
  return maintenant;
}

// Valeur retardée (pour la recherche au fil de la frappe).
export function useRetarde(valeur, delai = 300) {
  const [retardee, setRetardee] = useState(valeur);
  useEffect(() => {
    const minuteur = setTimeout(() => setRetardee(valeur), delai);
    return () => clearTimeout(minuteur);
  }, [valeur, delai]);
  return retardee;
}

/*
 * Charge une ressource du back-office. Les actions annulables en attente partent d'abord,
 * pour que la liste rechargée soit à jour. Un rechargement garde les données affichées.
 */
export function useDonnees(chemin) {
  const { vider } = useActionAnnulable();
  const [etat, setEtat] = useState({ data: null, erreur: null, chargement: Boolean(chemin) });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!chemin) return undefined;
    const controleur = new AbortController();
    let actif = true;
    setEtat((s) => ({ ...s, chargement: true, erreur: null }));
    vider()
      .then(() => requete(chemin, { signal: controleur.signal }))
      .then((contenu) => actif && setEtat({ data: contenu?.data ?? contenu, erreur: null, chargement: false }))
      .catch((erreur) => {
        if (erreur.name !== 'AbortError' && actif) setEtat((s) => ({ ...s, erreur, chargement: false }));
      });
    return () => {
      actif = false;
      controleur.abort();
    };
  }, [chemin, version, vider]);

  // Relance le chargement.
  const recharger = useCallback(() => setVersion((v) => v + 1), []);
  // Modifie localement les données (mise à jour optimiste).
  const modifier = useCallback((fn) => setEtat((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })), []);
  return { ...etat, recharger, modifier };
}

/*
 * Liste paginée avec « Voir plus ». `chemin` contient déjà les filtres (sans page/parPage).
 * Changer de filtre vide la liste (squelette) ; recharger garde l'affichage en place.
 */
export function useListe(chemin, { parPage = 20 } = {}) {
  const { vider } = useActionAnnulable();
  const [etat, setEtat] = useState({ items: null, total: 0, page: 1, erreur: null, chargement: true, suite: false, chemin: null });
  const [version, setVersion] = useState(0);
  const separateur = chemin.includes('?') ? '&' : '?';

  useEffect(() => {
    const controleur = new AbortController();
    let actif = true;
    setEtat((s) => ({ ...s, items: s.chemin === chemin ? s.items : null, chargement: true, erreur: null }));
    vider()
      .then(() => requete(`${chemin}${separateur}page=1&parPage=${parPage}`, { signal: controleur.signal }))
      .then((contenu) => {
        if (!actif) return;
        setEtat({ items: contenu.data ?? [], total: contenu.meta?.total ?? contenu.data?.length ?? 0, page: 1, erreur: null, chargement: false, suite: false, chemin });
      })
      .catch((erreur) => {
        if (erreur.name !== 'AbortError' && actif) setEtat((s) => ({ ...s, erreur, chargement: false, chemin }));
      });
    return () => {
      actif = false;
      controleur.abort();
    };
  }, [chemin, separateur, parPage, version, vider]);

  // Charge la page suivante et l'ajoute à la liste.
  const plus = useCallback(async () => {
    setEtat((s) => ({ ...s, suite: true }));
    try {
      const contenu = await requete(`${chemin}${separateur}page=${etat.page + 1}&parPage=${parPage}`);
      setEtat((s) => {
        const connus = new Set((s.items ?? []).map((x) => x.id));
        return { ...s, items: [...(s.items ?? []), ...contenu.data.filter((x) => !connus.has(x.id))], total: contenu.meta?.total ?? s.total, page: s.page + 1, suite: false };
      });
    } catch (erreur) {
      setEtat((s) => ({ ...s, suite: false, erreur }));
    }
  }, [chemin, separateur, parPage, etat.page]);

  // Relance le chargement de la première page.
  const recharger = useCallback(() => setVersion((v) => v + 1), []);

  // Retire un élément de la liste (mise à jour optimiste) et renvoie de quoi le remettre.
  const retirer = useCallback((id) => {
    let sauvegarde = null;
    setEtat((s) => {
      const index = (s.items ?? []).findIndex((x) => x.id === id);
      if (index < 0) return s;
      sauvegarde = { index, item: s.items[index] };
      return { ...s, items: s.items.filter((x) => x.id !== id), total: Math.max(0, s.total - 1) };
    });
    // Remet l'élément à sa place.
    return () =>
      setEtat((s) => {
        if (!sauvegarde || (s.items ?? []).some((x) => x.id === id)) return s;
        const items = [...(s.items ?? [])];
        items.splice(Math.min(sauvegarde.index, items.length), 0, sauvegarde.item);
        return { ...s, items, total: s.total + 1 };
      });
  }, []);

  // Remplace un élément par sa version à jour.
  const remplacer = useCallback((item) => {
    setEtat((s) => ({ ...s, items: (s.items ?? []).map((x) => (x.id === item.id ? item : x)) }));
  }, []);

  // Ajoute un élément en tête de liste.
  const ajouter = useCallback((item) => {
    setEtat((s) => ({ ...s, items: [item, ...(s.items ?? [])], total: s.total + 1 }));
  }, []);

  const reste = Math.max(0, etat.total - (etat.items?.length ?? 0));
  return { ...etat, reste, plus, recharger, retirer, remplacer, ajouter };
}

// Indique si l'utilisateur est en train d'écrire (les raccourcis clavier ne doivent pas se déclencher).
function enTrainDEcrire(cible) {
  if (!cible) return false;
  const tag = cible.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || cible.isContentEditable;
}

/*
 * Raccourcis clavier simples (sans Ctrl/Alt), ignorés pendant la saisie et quand une fenêtre est ouverte.
 * touches : { j: fn, k: fn, Enter: fn, '?': fn }.
 */
export function useRaccourcis(touches, actif = true) {
  const ref = useRef(touches);
  useEffect(() => {
    ref.current = touches;
  });
  useEffect(() => {
    if (!actif) return undefined;
    // Déclenche la fonction associée à la touche pressée.
    const surTouche = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || enTrainDEcrire(event.target)) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      const fn = ref.current[event.key];
      if (!fn) return;
      event.preventDefault();
      fn(event);
    };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, [actif]);
}

// Navigation clavier j/k dans une liste : renvoie l'index de l'élément suivant ou précédent.
export function voisin(items, idCourant, sens) {
  if (!items?.length) return null;
  const index = items.findIndex((x) => x.id === idCourant);
  if (index < 0) return items[0];
  return items[Math.min(items.length - 1, Math.max(0, index + sens))];
}

// Élément qui suit (ou, à défaut, qui précède) celui qu'on vient de traiter.
export function suivantDe(items, id) {
  const index = (items ?? []).findIndex((x) => x.id === id);
  if (index < 0) return null;
  return items[index + 1] ?? items[index - 1] ?? null;
}

/*
 * Élément sélectionné dans une vue liste + détail, gardé dans l'URL (?id=…) pour pouvoir partager le lien.
 * Sur grand écran, le premier élément est ouvert d'office pour aller vite.
 */
export function useSelection(items, { auto = true } = {}) {
  const [params, setParams] = useSearchParams();
  const idBrut = params.get('id');
  const courant = items?.find((x) => String(x.id) === idBrut) ?? null;

  // Sélectionne un élément (ou aucun avec null).
  const selectionner = useCallback(
    (id) =>
      setParams(
        (p) => {
          const n = new URLSearchParams(p);
          if (id == null) n.delete('id');
          else n.set('id', String(id));
          return n;
        },
        { replace: true },
      ),
    [setParams],
  );

  // Une seule ouverture automatique par liste : fermer le détail (Échap) reste possible.
  const premierId = items?.[0]?.id;
  const dejaOuvert = useRef(null);
  useEffect(() => {
    if (!auto || premierId == null || courant || dejaOuvert.current === premierId) return;
    dejaOuvert.current = premierId;
    if (window.matchMedia('(min-width: 1024px)').matches) selectionner(premierId);
  }, [auto, premierId, courant, selectionner]);

  return { id: idBrut, courant, selectionner };
}

// Filtre gardé dans l'URL (?statut=…), avec une valeur par défaut.
export function useParametre(nom, defaut) {
  const [params, setParams] = useSearchParams();
  const valeur = params.get(nom) ?? defaut;
  // Change la valeur (et oublie la sélection courante).
  const changer = useCallback(
    (v) =>
      setParams(
        (p) => {
          const n = new URLSearchParams(p);
          if (v === defaut || v == null || v === '') n.delete(nom);
          else n.set(nom, v);
          n.delete('id');
          return n;
        },
        { replace: true },
      ),
    [setParams, nom, defaut],
  );
  return [valeur, changer];
}
