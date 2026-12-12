import { ArrowLeft, ChevronRight, Ear, MessageCircle, Phone, Send, Users, Wind } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ECOUTE, LIENS_PROCHE, lienWhatsApp, SECOURS } from '../../content/aide.js';
import { api } from '../../lib/api.js';
import { Modale } from '../ui.jsx';
import { useUrgence } from './UrgenceContext.jsx';
import { RESPIRER_CALME } from '../../lib/outils.js';

const VIDE = { prenom: '', procheNom: '', procheLien: '', procheTelephone: '', message: '', consentement: false };

/*
 * Fenêtre « J'ai besoin d'aide » : sombre et calme.
 * 1. Les secours d'abord (danger immédiat). 2. Choisir avec qui parler. 3. Toujours une autre option.
 */
export default function UrgenceModal() {
  const { ouvert, etapeDepart, fermerUrgence } = useUrgence();
  const [etape, setEtape] = useState('choix');
  const navigate = useNavigate();

  useEffect(() => {
    if (ouvert) setEtape(etapeDepart);
  }, [ouvert, etapeDepart]);

  const ecouteJoignable = Boolean(ECOUTE.telephone || ECOUTE.whatsapp);

  /*
   * « Quelqu'un que je ne connais pas » : affiche la ligne d'écoute et prévient l'équipe.
   * Tant qu'aucune ligne n'est joignable, on ne promet pas d'écoute : on mène tout droit
   * à la question privée (réponse écrite d'un·e pro), sans écran intermédiaire.
   */
  function choisirPro() {
    if (!ecouteJoignable) {
      fermerUrgence();
      navigate('/questions?type=confidentielle');
      return;
    }
    setEtape('pro');
    api('/urgence/demandes', { method: 'POST', body: { type: 'inconnu' } }).catch(() => {});
  }

  return (
    <Modale ouvert={ouvert} onFermer={fermerUrgence} label="Trouver de l’aide maintenant" ton="sombre" largeur="max-w-[600px]">
      {etape !== 'choix' && etape !== 'envoye' && (
        <button type="button" onClick={() => setEtape('choix')} className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-white/70 hover:text-white">
          <ArrowLeft size={18} aria-hidden="true" />
          Retour
        </button>
      )}

      {etape === 'choix' && (
        <>
          <h2 className="pr-12 text-[clamp(1.8rem,5vw,2.3rem)] font-semibold text-white">Tu n’es pas seul·e.</h2>
          <p className="mt-2 text-[1.05rem] text-white/75">Prends une seconde. Choisis ce qui te semble le plus simple maintenant.</p>

          <div className="mt-6 rounded-2xl bg-clay/20 p-4 ring-1 ring-clay/50">
            <p className="font-semibold text-white">Ta vie ou celle de quelqu’un est en danger maintenant ?</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SECOURS.map((s) => (
                <a key={s.numero} href={`tel:${s.numero}`} className="btn btn-clay btn-sm">
                  <Phone size={16} aria-hidden="true" />
                  {s.nom} · {s.numero}
                </a>
              ))}
            </div>
          </div>

          <div className="mt-5 grid gap-3">
            <Option icone={Users} titre="Quelqu’un que je connais" texte="On appelle la personne de ton choix pour qu’elle vienne vers toi, avec tact." onClick={() => setEtape('proche')} />
            <Option
              icone={Ear}
              titre="Quelqu’un que je ne connais pas"
              texte={ecouteJoignable ? 'Un·e professionnel·le t’écoute, sans jugement et sans ton nom.' : 'Écris à un·e professionnel·le, sans ton nom. Réponse écrite sous 48 h.'}
              onClick={choisirPro}
            />
            <Link to={RESPIRER_CALME} onClick={fermerUrgence} className="group flex items-center gap-4 rounded-2xl bg-white/6 p-4 text-left ring-1 ring-white/10 transition-colors hover:bg-white/10">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-lagoon/20 text-lagoon">
                <Wind size={22} aria-hidden="true" />
              </span>
              <span className="grow">
                <strong className="block text-white">Juste respirer, 2 minutes</strong>
                <span className="text-[0.95rem] text-white/65">Pour faire redescendre la vague, là, tout de suite.</span>
              </span>
              <ChevronRight size={20} className="text-white/50" aria-hidden="true" />
            </Link>
          </div>
        </>
      )}

      {etape === 'proche' && <ProcheForm onSent={() => setEtape('envoye')} />}

      {etape === 'envoye' && (
        <div className="py-4 text-center">
          <p className="text-[clamp(1.7rem,5vw,2.1rem)] font-semibold text-white font-display">C’est noté. Tu as bien fait.</p>
          <p className="mx-auto mt-3 max-w-[44ch] text-white/75">
            Quelqu’un de l’équipe va appeler cette personne dès que possible. En attendant, reste dans un endroit où tu te sens en sécurité.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to={RESPIRER_CALME} onClick={fermerUrgence} className="btn btn-gold">
              <Wind size={18} aria-hidden="true" />
              Respirer en attendant
            </Link>
            <button type="button" className="btn btn-sombre" onClick={choisirPro}>
              {ecouteJoignable ? 'Parler à un·e pro' : 'Écrire à un·e pro'}
            </button>
          </div>
        </div>
      )}

      {etape === 'pro' && (
        <>
          <h2 className="pr-12 text-[1.9rem] font-semibold text-white">Parle à un·e professionnel·le</h2>
          <p className="mt-2 text-white/75">{ECOUTE.description}</p>
          {ecouteJoignable ? (
            <div className="mt-5 grid gap-3 rounded-2xl bg-white/6 p-5 ring-1 ring-white/10">
              <p className="font-display text-[1.25rem] font-semibold text-white">{ECOUTE.nom}</p>
              {ECOUTE.horaires && <p className="text-white/70">{ECOUTE.horaires}</p>}
              <div className="flex flex-wrap gap-2">
                {ECOUTE.telephone && (
                  <a href={`tel:${ECOUTE.telephone.replace(/\s/g, '')}`} className="btn btn-gold">
                    <Phone size={18} aria-hidden="true" />
                    Appeler le {ECOUTE.telephone}
                  </a>
                )}
                {ECOUTE.whatsapp && (
                  <a href={lienWhatsApp(ECOUTE.whatsapp)} target="_blank" rel="noreferrer" className="btn btn-sombre">
                    <MessageCircle size={18} aria-hidden="true" />
                    Écrire sur WhatsApp
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded-2xl bg-white/6 p-5 ring-1 ring-white/10">
              <p className="text-white/85">La ligne d’écoute Dhiki ouvre bientôt. Voici ce que tu peux faire dès maintenant :</p>
            </div>
          )}
          <div className="mt-4 grid gap-3">
            <Link to="/questions?type=confidentielle" onClick={fermerUrgence} className="btn btn-sombre justify-start">
              <Send size={18} aria-hidden="true" />
              Écrire une question confidentielle (réponse d’un·e pro)
            </Link>
            <Link to="/aide" onClick={fermerUrgence} className="btn btn-sombre justify-start">
              <Phone size={18} aria-hidden="true" />
              Voir tous les contacts d’aide
            </Link>
          </div>
        </>
      )}
    </Modale>
  );
}

// Grande option cliquable de la fenêtre d'aide.
function Option({ icone: Icone, titre, texte, onClick }) {
  return (
    <button type="button" onClick={onClick} className="group flex w-full items-center gap-4 rounded-2xl bg-white/6 p-4 text-left ring-1 ring-white/10 transition-colors hover:bg-white/10 active:scale-[0.99]">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
        <Icone size={22} aria-hidden="true" />
      </span>
      <span className="grow">
        <strong className="block text-[1.05rem] text-white">{titre}</strong>
        <span className="text-[0.95rem] text-white/65">{texte}</span>
      </span>
      <ChevronRight size={20} className="text-white/50 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </button>
  );
}

// Formulaire de mise en relation : la personne de confiance que l'équipe va appeler.
function ProcheForm({ onSent }) {
  const [valeurs, setValeurs] = useState(VIDE);
  const [etat, setEtat] = useState({ envoi: false, erreur: null });

  // Met à jour un champ du formulaire.
  const maj = (champ) => (event) => {
    const valeur = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setValeurs((v) => ({ ...v, [champ]: valeur }));
  };

  // Envoie la demande de mise en relation à l'API.
  async function envoyer(event) {
    event.preventDefault();
    setEtat({ envoi: true, erreur: null });
    try {
      await api('/urgence/demandes', { method: 'POST', body: { type: 'proche', ...valeurs } });
      onSent();
    } catch (error) {
      setEtat({ envoi: false, erreur: error });
    }
  }

  const pret = valeurs.procheNom.trim() && valeurs.procheTelephone.trim().length >= 8 && valeurs.consentement;
  const saisie = 'w-full rounded-xl border border-white/15 bg-white/8 px-4 py-3 text-white placeholder:text-white/40 focus:border-gold focus:outline-none';

  return (
    <form onSubmit={envoyer} noValidate className="grid gap-4">
      <h2 className="pr-12 text-[1.9rem] font-semibold text-white">Qui veux-tu qu’on appelle ?</h2>
      <p className="-mt-2 text-white/70">On lui dit simplement que tu as besoin d’elle, sans rien révéler d’autre.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5">
          <span className="font-semibold text-white">Son prénom</span>
          <input className={saisie} value={valeurs.procheNom} onChange={maj('procheNom')} maxLength={80} autoComplete="off" required />
        </label>
        <label className="grid gap-1.5">
          <span className="font-semibold text-white">Qui est-ce ?</span>
          <select className={saisie} value={valeurs.procheLien} onChange={maj('procheLien')}>
            <option value="">Je préfère ne pas dire</option>
            {LIENS_PROCHE.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="grid gap-1.5">
        <span className="font-semibold text-white">Son numéro de téléphone</span>
        <input className={saisie} type="tel" inputMode="tel" value={valeurs.procheTelephone} onChange={maj('procheTelephone')} maxLength={20} placeholder="+228 …" autoComplete="off" required />
      </label>
      <label className="grid gap-1.5">
        <span className="font-semibold text-white">Ton prénom (facultatif)</span>
        <input className={saisie} value={valeurs.prenom} onChange={maj('prenom')} maxLength={40} autoComplete="off" />
      </label>
      <label className="grid gap-1.5">
        <span className="font-semibold text-white">Un mot à lui transmettre ? (facultatif)</span>
        <textarea className={saisie} value={valeurs.message} onChange={maj('message')} rows={2} maxLength={600} />
      </label>
      <label className="flex items-start gap-3 text-white/85">
        <input type="checkbox" className="mt-1 size-5 accent-[#f2b33d]" checked={valeurs.consentement} onChange={maj('consentement')} />
        <span>
          J’accepte que l’équipe Dhiki appelle cette personne.{' '}
          <Link to="/confidentialite#urgence" className="underline underline-offset-4">
            Ce que deviennent ces informations
          </Link>
        </span>
      </label>
      {etat.erreur && (
        <p role="alert" className="rounded-xl bg-clay/25 p-3 text-white">
          {etat.erreur.status === 429 ? etat.erreur.message : 'L’envoi n’a pas abouti. Vérifie le numéro et réessaie. Si c’est urgent, appelle le 117.'}
        </p>
      )}
      <button type="submit" className="btn btn-gold w-full" disabled={!pret || etat.envoi}>
        <Send size={18} aria-hidden="true" />
        {etat.envoi ? 'Envoi…' : 'Envoyer la demande'}
      </button>
    </form>
  );
}
