import { LegalPage, LegalSection, legalMetadata } from "@/modules/legal/components/legal-page";
import { PUBLISHER, shown } from "@/modules/legal/domain/publisher";

export const metadata = legalMetadata(
  "Politique de confidentialité",
  "Les données que Revio garde, qui peut les voir, et comment les récupérer ou les effacer.",
  "/confidentialite",
);

// Every statement here describes the code. Change this page in the same pull request as the behaviour.
export default function PrivacyPage() {
  return (
    <LegalPage title="Politique de confidentialité">
      <LegalSection title="En bref">
        <ul>
          <li>Tes notes et tes matières ne sont jamais montrées aux autres utilisateurs.</li>
          <li>
            Revio n&apos;affiche pas de publicité et n&apos;utilise aucun outil de mesure d&apos;audience
            extérieur. Il compte lui-même les pages vues, sans cookie (voir plus bas).
          </li>
          <li>Tu peux télécharger tes données et supprimer ton compte depuis ton profil.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Qui est responsable de tes données">
        <p>
          {shown(PUBLISHER.name)}
          {PUBLISHER.nonProfessional ? ", éditeur non professionnel" : `, ${shown(PUBLISHER.address)}`}.
          Contact : {shown(PUBLISHER.contactEmail)}.
        </p>
      </LegalSection>

      <LegalSection title="Les données que Revio garde">
        <ul>
          <li>
            <strong>Compte :</strong> ton adresse e-mail et ton mot de passe (conservé sous forme chiffrée non
            réversible par le service de connexion).
          </li>
          <li>
            <strong>Profil :</strong> pseudo, nom affiché, fuseau horaire et réglages.
          </li>
          <li>
            <strong>Informations facultatives :</strong> établissement, niveau d&apos;études et sexe.
          </li>
          <li>
            <strong>Scolarité :</strong> matières, notes, coefficients, objectifs, examens, scénarios du
            simulateur et agenda.
          </li>
          <li>
            <strong>Révisions :</strong> séances, XP, série, trophées et forêt.
          </li>
          <li>
            <strong>Social :</strong> amis, groupes, binôme, publications, réactions, commentaires, fiches,
            duels, notifications, signalements et personnes bloquées.
          </li>
          <li>
            <strong>Pronote (facultatif) :</strong> si tu connectes ton compte Pronote, Revio garde
            l&apos;adresse du serveur Pronote de ton établissement, ton identifiant Pronote, le nom de
            l&apos;établissement et une clé de connexion chiffrée (jamais ton mot de passe). Il lit seulement
            tes notes (matière, note, barème, coefficient, date, intitulé) et les range avec les autres. La
            déconnexion efface la clé ; tu choisis de garder ou d&apos;effacer les notes récupérées.
          </li>
          <li>
            <strong>École Directe (facultatif) :</strong> si tu connectes ton compte École Directe, Revio
            garde ton identifiant, ton mot de passe et ta réponse à sa question de sécurité, chiffrés (École
            Directe ne donne pas de clé durable), ainsi que le numéro de ton compte et le nom de
            l&apos;établissement. Il lit seulement tes notes, comme pour Pronote. La déconnexion efface tout
            cela ; tu choisis de garder ou d&apos;effacer les notes récupérées.
          </li>
          <li>
            <strong>Relecture automatique :</strong> une fois un compte Pronote ou École Directe connecté, le
            serveur de Revio peut relire tes notes environ toutes les heures, même quand l&apos;application
            est fermée. Il ne lit que tes notes et s&apos;arrête dès que le service refuse la connexion ou que
            tu déconnectes ton compte.
          </li>
          <li>
            <strong>Photo de fin de séance (facultative) :</strong> la photo que tu ajoutes à une séance
            publiée et sa légende. Ton navigateur la redimensionne et la réenregistre avant l&apos;envoi, ce
            qui retire les informations cachées du fichier (lieu, modèle du téléphone). Elle est effacée 24
            heures après sa publication.
          </li>
        </ul>
        <p>
          Quand tu importes un relevé ou une fiche de matières, le fichier est lu dans ton navigateur : il
          n&apos;est pas conservé par Revio. Seules les lignes que tu valides sont enregistrées.
        </p>
      </LegalSection>

      <LegalSection title="Pourquoi">
        <p>
          Pour faire fonctionner ton compte et les fonctions que tu utilises : calculer tes moyennes, suivre
          tes révisions et les partager avec tes amis si tu le veux. Les informations facultatives ne sont pas
          nécessaires pour utiliser Revio. Tes données ne sont pas vendues.
        </p>
      </LegalSection>

      <LegalSection title="Qui peut voir quoi">
        <ul>
          <li>
            <strong>Les autres comptes connectés</strong> peuvent voir ton pseudo et ton nom affiché, pour te
            trouver et t&apos;ajouter. Ne mets rien de personnel dans ces champs.
          </li>
          <li>
            <strong>Tes amis</strong> peuvent voir ce que tu partages : séances publiées, photos de fin de
            séance (pendant 24 heures), statut « en train de réviser », classement, fiches, commentaires. Des
            réglages de confidentialité permettent de limiter le partage.
          </li>
          <li>
            <strong>Les membres de tes groupes</strong> voient ton pseudo et les minutes publiées. Ton binôme
            voit quels jours tu as validés, séances privées comprises.
          </li>
          <li>
            <strong>Les administrateurs de Revio</strong> ont une liste des comptes : adresse e-mail, dates
            d&apos;inscription et de dernière connexion, pseudo, nom affiché, établissement et niveau. Ils
            voient aussi, pour chaque compte, les données de jeu (XP, niveau, série, temps de révision, nombre
            de séances) et les pages visitées. Ils peuvent corriger ton total d&apos;XP ; chaque correction
            est enregistrée. Jamais tes notes ni tes matières.
          </li>
          <li>
            Les personnes qui développent Revio peuvent techniquement accéder à la base de données, par
            exemple pour réparer un problème ou relire un signalement.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Nos prestataires">
        <ul>
          <li>
            <strong>Supabase</strong> : base de données, connexion et e-mail de confirmation. La base est
            hébergée en Irlande.
          </li>
          <li>
            <strong>Vercel</strong> : hébergement du site. Les pages sont préparées à Dublin et distribuées
            par un réseau mondial.
          </li>
        </ul>
        <p>
          Ces entreprises peuvent traiter des données hors de l&apos;Union européenne, notamment aux
          États-Unis, et conservent des journaux techniques (par exemple l&apos;adresse IP). Leurs engagements
          sont décrits dans la <a href="https://supabase.com/privacy">politique de Supabase</a> et la{" "}
          <a href="https://vercel.com/legal/privacy-notice">politique de Vercel</a>.
        </p>
      </LegalSection>

      <LegalSection title="Pages vues">
        <p>
          Pour savoir quelles pages servent, Revio enregistre chaque page affichée : son adresse (les
          identifiants et codes d&apos;invitation sont masqués) et l&apos;heure. Si tu es connecté, elle est
          rattachée à ton compte ; sinon, à personne. Aucun cookie, aucune adresse IP, aucun service
          extérieur. Seuls les administrateurs de Revio voient ces chiffres. Ils sont effacés au bout de 13
          mois, ou avec ton compte.
        </p>
      </LegalSection>

      <LegalSection title="Cookies et stockage sur ton appareil">
        <p>Revio n&apos;utilise que ce qui sert à son fonctionnement :</p>
        <ul>
          <li>des cookies de connexion, pour que tu restes connecté ;</li>
          <li>
            des cookies pour la langue (un an), une invitation reçue (sept jours), « Continuer sans
            enregistrer » (un jour) et la réinitialisation du mot de passe (quelques minutes) ;
          </li>
          <li>
            un stockage local pour des préférences d&apos;affichage : animations, navigation, semaine de
            l&apos;agenda, coffre du jour.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Durée de conservation">
        <p>
          Une photo de fin de séance est effacée 24 heures après sa publication (ou avant, si tu la
          supprimes). Tes autres données sont gardées tant que ton compte existe. Les comptes inutilisés ne
          sont pas encore effacés automatiquement. La suppression du compte efface ton profil et tes contenus.
          Un groupe que tu possédais passe à son plus ancien membre.
        </p>
      </LegalSection>

      <LegalSection title="Tes droits">
        <p>
          Dans ton profil, tu peux corriger tes informations, <strong>exporter tes données</strong> et{" "}
          <strong>supprimer ton compte</strong>. Tu peux aussi demander à accéder à tes données, à les
          corriger, les effacer, en limiter l&apos;usage ou t&apos;y opposer, en écrivant à{" "}
          {shown(PUBLISHER.contactEmail)}. Si la réponse ne te convient pas, tu peux saisir la{" "}
          <a href="https://www.cnil.fr">CNIL</a>.
        </p>
      </LegalSection>

      <LegalSection title="Si tu as moins de 15 ans">
        <p>
          Demande l&apos;accord d&apos;un de tes parents avant de créer un compte. Un parent peut nous écrire
          pour consulter ou supprimer les données de son enfant.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
