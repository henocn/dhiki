import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, surErreurSession } from './api.js';

/*
 * Session du back-office. Le cookie est httpOnly : on demande /auth/moi pour savoir qui est connecté.
 * statut : 'chargement' | 'anonyme' | 'mot-de-passe' (mot de passe temporaire à changer) | 'connecte' | 'erreur'.
 */

const SessionContext = createContext(null);

const ANONYME = { statut: 'anonyme', utilisateur: null, permissions: [], expiree: false, erreur: null };

// Fournit la session courante et les actions de connexion à tout le back-office.
export function SessionProvider({ children }) {
  const [etat, setEtat] = useState({ ...ANONYME, statut: 'chargement' });
  const [essai, setEssai] = useState(0);

  // Enregistre le profil renvoyé par l'API ({ utilisateur, permissions }).
  const appliquer = useCallback((profil) => {
    setEtat({
      statut: profil.utilisateur.motDePasseAChanger ? 'mot-de-passe' : 'connecte',
      utilisateur: profil.utilisateur,
      permissions: profil.permissions ?? [],
      expiree: false,
      erreur: null,
    });
    return profil;
  }, []);

  useEffect(() => {
    let actif = true;
    api
      .get('/auth/moi')
      .then((profil) => actif && appliquer(profil))
      .catch((erreur) => {
        if (!actif) return;
        if (erreur.status === 401) setEtat(ANONYME);
        else setEtat({ ...ANONYME, statut: 'erreur', erreur });
      });
    return () => {
      actif = false;
    };
  }, [appliquer, essai]);

  // Une requête refusée en cours de route renvoie vers la connexion ou le changement de mot de passe.
  useEffect(
    () =>
      surErreurSession((evenement) => {
        if (evenement === 'deconnecte') setEtat((s) => (s.statut === 'anonyme' ? s : { ...ANONYME, expiree: true }));
        if (evenement === 'mot-de-passe') setEtat((s) => ({ ...s, statut: 'mot-de-passe' }));
      }),
    [],
  );

  // Connexion par email et mot de passe.
  const connexion = useCallback((email, motDePasse) => api.post('/auth/connexion', { email, motDePasse }).then(appliquer), [appliquer]);

  // Déconnexion (la session est fermée côté serveur, même si la requête échoue on repart à zéro).
  const deconnexion = useCallback(async () => {
    try {
      await api.post('/auth/deconnexion');
    } finally {
      setEtat(ANONYME);
    }
  }, []);

  // Change le mot de passe de la personne connectée.
  const changerMotDePasse = useCallback((actuel, nouveau) => api.post('/auth/mot-de-passe', { actuel, nouveau }).then(appliquer), [appliquer]);

  // Relance la vérification de session (après une erreur réseau).
  const reessayer = useCallback(() => {
    setEtat((s) => ({ ...s, statut: 'chargement' }));
    setEssai((n) => n + 1);
  }, []);

  const valeur = useMemo(
    () => ({
      ...etat,
      // Indique si le rôle courant a une permission (l'UI se base sur les permissions, pas sur le rôle).
      peut: (permission) => etat.permissions.includes(permission),
      connexion,
      deconnexion,
      changerMotDePasse,
      reessayer,
    }),
    [etat, connexion, deconnexion, changerMotDePasse, reessayer],
  );

  return <SessionContext.Provider value={valeur}>{children}</SessionContext.Provider>;
}

// Accède à la session du back-office.
export function useSession() {
  const contexte = useContext(SessionContext);
  if (!contexte) throw new Error('useSession doit être utilisé dans <SessionProvider>.');
  return contexte;
}
