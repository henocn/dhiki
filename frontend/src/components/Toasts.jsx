import { CheckCircle2, CircleAlert, X } from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const ToastsContext = createContext(null);

/*
 * Notifications courtes en bas d'écran. Même verbe que le bouton (« Publier » → « Publié »).
 * Une action « Annuler » remplace les fenêtres de confirmation pour les gestes réversibles.
 * Les erreurs restent affichées jusqu'à fermeture.
 */
export function ToastsProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const compteur = useRef(0);

  // Retire une notification.
  const retirer = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  // Affiche une notification : notifier('Publié', { action: { libelle: 'Annuler', faire }, erreur: false }).
  const notifier = useCallback(
    (message, { action, erreur = false, duree = 6000 } = {}) => {
      const id = ++compteur.current;
      setToasts((t) => [...t.slice(-2), { id, message, action, erreur }]);
      if (!erreur) setTimeout(() => retirer(id), duree);
      return id;
    },
    [retirer],
  );

  const valeur = useMemo(() => ({ notifier, retirer }), [notifier, retirer]);

  return (
    <ToastsContext.Provider value={valeur}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[400] flex flex-col items-center gap-2 px-4 sm:bottom-6" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.erreur ? 'alert' : 'status'}
            className="pointer-events-auto flex max-w-[520px] items-center gap-3 rounded-2xl bg-ink py-3 pr-2 pl-4 text-paper shadow-lift animate-lever"
          >
            {t.erreur ? <CircleAlert size={20} className="shrink-0 text-gold" aria-hidden="true" /> : <CheckCircle2 size={20} className="shrink-0 text-lagoon" aria-hidden="true" />}
            <span className="text-[0.96rem] font-medium">{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="ml-1 min-h-10 rounded-full px-3 font-semibold text-gold underline-offset-4 hover:underline"
                onClick={() => {
                  t.action.faire();
                  retirer(t.id);
                }}
              >
                {t.action.libelle}
              </button>
            )}
            <button type="button" className="inline-flex size-9 items-center justify-center rounded-full opacity-70 hover:opacity-100" aria-label="Fermer la notification" onClick={() => retirer(t.id)}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastsContext.Provider>
  );
}

// Accède à notifier() / retirer().
export function useToasts() {
  const contexte = useContext(ToastsContext);
  if (!contexte) throw new Error('useToasts doit être utilisé dans <ToastsProvider>.');
  return contexte;
}
