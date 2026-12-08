import { Link } from 'react-router';
import { ACompleter, CorpsAvecSommaire, EnTetePage, SectionTexte } from '../components/contenus/PageTexte.jsx';
import { EDITEUR, EQUIPE, HEBERGEUR } from '../content/equipe.js';

const SECTIONS = [
  { id: 'editeur', titre: 'Éditeur du site' },
  { id: 'hebergement', titre: 'Hébergement' },
  { id: 'equipe', titre: 'L’équipe et les pros' },
  { id: 'service', titre: 'Nature du service' },
  { id: 'propriete', titre: 'Propriété intellectuelle' },
  { id: 'donnees', titre: 'Données personnelles' },
];

// Nombre de champs encore à compléter (affiché pour l'équipe, en haut de page).
const RESTANTS = [...Object.values(EDITEUR), ...Object.values(HEBERGEUR), ...EQUIPE.flatMap((m) => [m.nom, m.details])].filter((v) => /^\[.*\]$/.test(String(v).trim())).length;

// Liste « libellé : valeur » des informations légales, en lignes séparées par des filets.
function Fiche({ lignes }) {
  return (
    <dl className="grid border-t border-line">
      {lignes.map(([libelle, valeur]) => (
        <div key={libelle} className="grid gap-0.5 border-b border-line py-4 sm:grid-cols-[220px_1fr] sm:gap-6">
          <dt className="text-[0.95rem] text-ink-soft">{libelle}</dt>
          <dd className="min-w-0 font-medium">
            <ACompleter valeur={valeur} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

// Mentions légales : éditeur, hébergeur, équipe et professionnel·les, limites du service.
export default function MentionsLegales() {
  return (
    <>
      <EnTetePage titre="Mentions légales" intro="Qui publie DHIKI, où le site est hébergé, et qui relit ce que tu y lis.">
        {RESTANTS > 0 && (
          <p className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-ink-faint px-4 py-2.5 text-[0.95rem] text-ink-soft">
            <span className="rounded-full bg-gold-tint px-2 py-0.5 text-[0.8rem] font-semibold text-ink">à compléter</span>
            {RESTANTS} informations sont en attente de validation par l’association avant la mise en ligne.
          </p>
        )}
      </EnTetePage>

      <CorpsAvecSommaire sections={SECTIONS}>
        <section id="editeur" className="scroll-mt-8" aria-labelledby="editeur-titre">
          <h2 id="editeur-titre" className="mb-5 text-[clamp(1.6rem,2.8vw,2.1rem)] font-bold">
            Éditeur du site
          </h2>
          <Fiche
            lignes={[
              ['Nom', EDITEUR.nom],
              ['Siège', EDITEUR.siege],
              ['Enregistrement', EDITEUR.enregistrement],
              ['Responsable de la publication', EDITEUR.responsablePublication],
              [
                'Contact',
                <a key="mail" href={`mailto:${EDITEUR.contact}`} className="lien">
                  {EDITEUR.contact}
                </a>,
              ],
            ]}
          />
        </section>

        <section id="hebergement" className="scroll-mt-8" aria-labelledby="hebergement-titre">
          <h2 id="hebergement-titre" className="mb-5 text-[clamp(1.6rem,2.8vw,2.1rem)] font-bold">
            Hébergement
          </h2>
          <Fiche
            lignes={[
              ['Hébergeur', HEBERGEUR.nom],
              ['Adresse', HEBERGEUR.adresse],
              ['Site web', HEBERGEUR.site],
            ]}
          />
        </section>

        <section id="equipe" className="scroll-mt-8" aria-labelledby="equipe-titre">
          <h2 id="equipe-titre" className="text-[clamp(1.6rem,2.8vw,2.1rem)] font-bold">
            L’équipe et les professionnel·les
          </h2>
          <p className="mt-3 max-w-[65ch] text-ink-soft">
            Les réponses aux questions sont rédigées par des professionnel·les de santé mentale habilité·es. Les articles et exercices sont relus par l’équipe éditoriale avant publication.
          </p>
          <ul className="mt-6 grid border-t border-line md:grid-cols-3">
            {EQUIPE.map((m, i) => (
              <li key={m.role} className={`flex flex-col gap-2 border-b border-line py-6 md:border-b-0 ${i > 0 ? 'md:border-l md:pl-6' : ''} ${i < EQUIPE.length - 1 ? 'md:pr-6' : ''}`}>
                <p className="text-[0.92rem] font-semibold text-ink-soft">{m.role}</p>
                <p className="font-display text-[1.15rem] font-semibold">
                  <ACompleter valeur={m.nom} />
                </p>
                <p className="text-[0.95rem] text-ink-soft">
                  <ACompleter valeur={m.details} />
                </p>
              </li>
            ))}
          </ul>
        </section>

        <SectionTexte id="service" titre="Nature du service">
          <p>
            DHIKI est un service d’information et d’accompagnement en bien-être mental. Il <strong>ne remplace pas</strong> un diagnostic, une consultation ou un traitement par un·e professionnel·le de santé, ni les
            services d’urgence. En cas de danger immédiat, appelle le 117 (police) ou le 118 (pompiers), ou une personne de confiance.
          </p>
        </SectionTexte>

        <SectionTexte id="propriete" titre="Propriété intellectuelle">
          <p>
            Les textes, exercices, illustrations et le logo DHIKI appartiennent à l’{EDITEUR.nom}, sauf mention contraire. Toute reproduction à des fins commerciales est interdite sans autorisation. Le partage à des
            fins non commerciales est encouragé, avec mention de la source.
          </p>
        </SectionTexte>

        <SectionTexte id="donnees" titre="Données personnelles">
          <p>
            Tout est expliqué simplement dans la <Link to="/confidentialite">politique de confidentialité</Link>.
          </p>
        </SectionTexte>
      </CorpsAvecSommaire>
    </>
  );
}
