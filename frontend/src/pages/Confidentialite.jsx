import { Link } from 'react-router';
import { CartesResume, CorpsAvecSommaire, EnTetePage, SectionTexte } from '../components/contenus/PageTexte.jsx';
import { EDITEUR } from '../content/equipe.js';

/*
 * Politique de confidentialité : ce qui est collecté, où, pourquoi et combien de temps.
 * Version de travail, à faire valider juridiquement avant la mise en ligne.
 */

const RESUME = [
  { chiffre: '0', titre: 'compte à créer', texte: 'Ni nom, ni e-mail, ni numéro de téléphone pour utiliser Dhiki.' },
  { chiffre: '100', unite: '%', titre: 'de tes écrits restent sur ton téléphone', texte: 'Ta météo, ton journal, tes écrits et tes favoris. Nous ne les voyons jamais.' },
  { chiffre: '90', unite: 'jours', titre: 'puis tes questions confidentielles s’effacent', texte: 'Les demandes d’aide urgente, elles, disparaissent après 30 jours.' },
  { chiffre: '0', titre: 'publicité', texte: 'Pas de revente de données, pas de traceurs publicitaires.' },
];

const SECTIONS = [
  { id: 'responsable', titre: 'Qui est responsable' },
  { id: 'appareil', titre: 'Ce qui reste sur ton appareil' },
  { id: 'questions', titre: 'Les questions' },
  { id: 'temoignages', titre: 'Les témoignages' },
  { id: 'urgence', titre: 'L’aide urgente' },
  { id: 'assistant', titre: 'L’assistant Dhiki' },
  { id: 'statistiques', titre: 'Statistiques de lecture' },
  { id: 'technique', titre: 'Données techniques' },
  { id: 'jamais', titre: 'Ce que nous ne faisons jamais' },
  { id: 'mineurs', titre: 'Si tu es mineur·e' },
  { id: 'droits', titre: 'Tes droits' },
  { id: 'securite', titre: 'Sécurité' },
];

// Page « Confidentialité » : l'essentiel en quatre chiffres, puis le détail section par section.
export default function Confidentialite() {
  const mail = <a href={`mailto:${EDITEUR.contact}`}>{EDITEUR.contact}</a>;
  return (
    <>
      <EnTetePage
        titre="Ce que Dhiki sait de toi : presque rien."
        intro="Tu peux tout lire, tout essayer et poser tes questions sans jamais dire qui tu es. Voici, en clair, ce qui est enregistré, où, et pour combien de temps."
        maj="Dernière mise à jour : décembre 2026 · Version de travail, à faire valider juridiquement avant la mise en ligne."
      />
      <CartesResume elements={RESUME} />

      <CorpsAvecSommaire sections={SECTIONS}>
        <SectionTexte id="responsable" titre="Qui est responsable de tes données">
          <p>
            Le responsable du traitement est l’{EDITEUR.nom} (coordonnées dans les <Link to="/mentions-legales">mentions légales</Link>). Pour toute question, écris à {mail}.
          </p>
        </SectionTexte>

        <SectionTexte id="appareil" titre="Ce qui reste uniquement sur ton appareil">
          <p>Ces informations sont enregistrées dans ton navigateur (le « stockage local ») et ne nous sont jamais envoyées :</p>
          <ul>
            <li>ta météo intérieure et ton tissu (les humeurs que tu notes) ;</li>
            <li>ton journal, tes lettres et tous tes écrits ;</li>
            <li>les lectures et outils que tu gardes pour plus tard ;</li>
            <li>tes réponses à « Faire le point », qui ne sont pas conservées une fois le parcours terminé ;</li>
            <li>tes réglages d’affichage (mode nuit, taille du texte) et les lectures que tu as marquées « ça m’a aidé ».</li>
          </ul>
          <p>
            Tu peux tout effacer d’un geste depuis <Link to="/mon-espace">Mon espace</Link>. Attention : sur un téléphone partagé, une autre personne qui utilise le même navigateur pourrait les voir. Nos conseils
            pour <Link to="/navigation-sure">naviguer en sécurité</Link> t’expliquent comment l’éviter.
          </p>
        </SectionTexte>

        <SectionTexte id="questions" titre="Les questions que tu nous envoies">
          <p>
            <strong>Question publique.</strong> Nous enregistrons ton texte, le pseudo facultatif que tu choisis et la date. La question n’est publiée qu’après relecture par un·e modérateur·rice, puis reste visible avec
            la réponse du ou de la professionnel·le. N’y mets aucune information qui permettrait de te reconnaître.
          </p>
          <p>
            <strong>Question confidentielle.</strong> Seuls ton texte et la date sont enregistrés. Elle n’est lue que par le ou la professionnel·le chargé·e de te répondre. Tu reçois un code de suivi : nous n’en gardons
            qu’une empreinte chiffrée, nous ne pouvons donc pas le retrouver si tu le perds. La question et sa réponse sont supprimées automatiquement 90 jours après l’envoi.
          </p>
        </SectionTexte>

        <SectionTexte id="temoignages" titre="Les témoignages">
          <p>
            Si tu partages un témoignage, nous enregistrons ton texte, ainsi que le prénom (ou pseudo), l’âge et la ville si tu choisis de les indiquer, avec la date de ton accord. Il n’est publié qu’après relecture
            par l’équipe, qui peut le raccourcir ou retirer un détail permettant de t’identifier. Tu peux demander son retrait à tout moment en écrivant à {mail}.
          </p>
        </SectionTexte>

        <SectionTexte id="urgence" titre="L’aide urgente">
          <p>
            <strong>Mise en relation avec un·e proche.</strong> Si tu nous demandes de contacter une personne de confiance, nous enregistrons son prénom, son numéro, le lien que vous avez, ainsi que ton prénom et ton
            message si tu les indiques. Seule l’équipe d’écoute y a accès, uniquement pour l’appeler. Ces informations sont supprimées automatiquement 30 jours après ta demande.
          </p>
          <p>
            <strong>Alerte à l’équipe.</strong> Quand une demande arrive, l’équipe reçoit un e-mail qui dit seulement qu’une nouvelle demande attend. Il ne contient ni nom, ni numéro, ni message : les détails ne se
            consultent que dans l’espace sécurisé de l’équipe.
          </p>
          <p>
            <strong>Parler à un·e professionnel·le.</strong> Quand tu choisis cette option, l’équipe reçoit un signal anonyme, sans aucune donnée sur toi, pour s’assurer que la ligne d’écoute est disponible.
          </p>
        </SectionTexte>

        <SectionTexte id="assistant" titre="L’assistant Dhiki">
          <p>
            L’assistant est une intelligence artificielle, pas un·e professionnel·le. Pour qu’il puisse te répondre, tes messages sont envoyés à un fournisseur d’intelligence artificielle, Anthropic, qui génère la
            réponse. Dhiki ne les enregistre pas dans sa base de données.
          </p>
          <p>Tu n’as pas besoin de donner ton nom pour lui parler. Évite d’écrire ce qui permettrait de te reconnaître : nom de famille, école, numéro, adresse.</p>
        </SectionTexte>

        <SectionTexte id="statistiques" titre="Statistiques de lecture">
          <p>
            Pour savoir quelles lectures sont utiles, nous comptons combien de fois chaque article est ouvert et combien de personnes ont cliqué sur « ça m’a aidé ». Ce sont de simples compteurs : ils ne contiennent
            aucune information sur toi et ne sont reliés à rien d’autre.
          </p>
        </SectionTexte>

        <SectionTexte id="technique" titre="Données techniques">
          <p>
            Pour protéger le service contre les abus (envois massifs, attaques), notre serveur utilise temporairement l’adresse IP de ton appareil afin de limiter le nombre d’envois. Elle n’est pas associée au contenu
            de tes messages et n’est pas conservée dans notre base de données. Les polices de caractères sont hébergées sur nos propres serveurs : aucun service tiers n’est contacté pendant ta visite.
          </p>
        </SectionTexte>

        <SectionTexte id="jamais" titre="Ce que nous ne faisons jamais">
          <ul>
            <li>vendre, louer ou partager tes données à des fins commerciales ;</li>
            <li>afficher de la publicité ou utiliser des traceurs publicitaires ;</li>
            <li>poser un diagnostic à partir de tes réponses.</li>
          </ul>
        </SectionTexte>

        <SectionTexte id="mineurs" titre="Si tu es mineur·e">
          <p>
            Dhiki est pensé pour les jeunes dès 12 ans et ne demande aucune donnée d’identité. Si un message laisse penser qu’une personne est en danger immédiat, l’équipe suit la procédure de protection définie avec
            ses professionnel·les. Cette procédure sera détaillée ici avant la mise en ligne.
          </p>
        </SectionTexte>

        <SectionTexte id="droits" titre="Tes droits">
          <p>
            Conformément à la loi togolaise n° 2019-014 du 29 octobre 2019 relative à la protection des données à caractère personnel, tu peux demander l’accès, la rectification ou la suppression des informations te
            concernant en écrivant à {mail}. Pour une question confidentielle, indique ton code de suivi : c’est le seul moyen de la retrouver.
          </p>
        </SectionTexte>

        <SectionTexte id="securite" titre="Sécurité">
          <p>
            Les échanges avec le site sont chiffrés (HTTPS). L’accès aux questions est limité aux personnes habilitées selon leur rôle, et les accès sensibles sont tracés, sans jamais enregistrer le contenu des
            questions confidentielles.
          </p>
        </SectionTexte>
      </CorpsAvecSommaire>
    </>
  );
}
