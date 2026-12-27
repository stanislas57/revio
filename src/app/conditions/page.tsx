import Link from "next/link";
import { LegalPage, LegalSection, legalMetadata } from "@/modules/legal/components/legal-page";
import { PUBLISHER, shown } from "@/modules/legal/domain/publisher";

export const metadata = legalMetadata(
  "Conditions d'utilisation",
  "Les règles pour utiliser Revio.",
  "/conditions",
);

export default function TermsPage() {
  return (
    <LegalPage title="Conditions d'utilisation">
      <LegalSection title="Le service">
        <p>
          Revio aide à suivre ses notes, organiser ses révisions et rester motivé avec ses amis. C&apos;est
          une version en cours de construction, proposée gratuitement. Elle peut changer, s&apos;interrompre
          ou contenir des erreurs.
        </p>
      </LegalSection>

      <LegalSection title="Ton compte">
        <ul>
          <li>Garde ton mot de passe pour toi.</li>
          <li>Si tu as moins de 15 ans, demande l&apos;accord d&apos;un parent avant de t&apos;inscrire.</li>
          <li>Tu peux supprimer ton compte à tout moment depuis ton profil.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Les calculs">
        <p>
          Les moyennes, notes à viser, priorités, XP et classements suivent des{" "}
          <strong>conventions Revio</strong>. Ce ne sont pas les règles officielles de ton établissement :
          vérifie son règlement et tes relevés.
        </p>
      </LegalSection>

      <LegalSection title="Ce qui est interdit">
        <ul>
          <li>Insulter, harceler, menacer ou humilier quelqu&apos;un.</li>
          <li>Publier un contenu illégal, violent, sexuel ou discriminatoire.</li>
          <li>
            Publier les informations personnelles d&apos;une autre personne, ou se faire passer pour elle.
          </li>
          <li>Copier dans une fiche un contenu que tu n&apos;as pas le droit de partager.</li>
          <li>
            Publier en photo une autre personne sans son accord, ou une photo qui montre ton adresse, ton
            établissement ou d&apos;autres informations personnelles.
          </li>
          <li>Tricher sur l&apos;XP, automatiser des actions ou chercher à contourner la sécurité.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Connexion à Pronote ou École Directe">
        <p>
          Revio peut lire tes notes depuis ton propre compte Pronote, si tu le connectes. Cette connexion
          n&apos;est ni proposée ni garantie par Index Education, l&apos;éditeur de Pronote : elle peut
          s&apos;arrêter à tout moment. Ne connecte que ton propre compte. Les notes récupérées restent
          privées, et ta moyenne officielle reste celle de ton établissement.
        </p>
        <p>
          De même pour École Directe : cette connexion n&apos;est ni proposée ni garantie par Aplim, son
          éditeur. Pour relire tes notes, Revio garde ton identifiant et ton mot de passe École Directe,
          chiffrés ; ne la connecte que si tu acceptes cela, et avec ton propre compte.
        </p>
      </LegalSection>

      <LegalSection title="Signaler et modérer">
        <p>
          Tu peux signaler un commentaire, une fiche ou une photo et bloquer une personne. Un contenu signalé
          disparaît pour toi aussitôt, puis pour tous sauf son auteur après deux signalements. Les
          signalements sont relus à la main : il n&apos;y a pas d&apos;alerte immédiate. Pour une urgence,
          écris à {shown(PUBLISHER.contactEmail)} ; si quelqu&apos;un est en danger, appelle le 112. Un
          contenu ou un compte qui enfreint ces règles peut être supprimé.
        </p>
      </LegalSection>

      <LegalSection title="Tes contenus et tes données">
        <p>
          Ce que tu écris reste à toi. Tu autorises Revio à l&apos;enregistrer et à le montrer aux personnes
          avec qui tu le partages. Voir la <Link href="/confidentialite">politique de confidentialité</Link>.
        </p>
      </LegalSection>

      <LegalSection title="Changements et droit applicable">
        <p>
          Ces conditions peuvent évoluer ; la date en haut de page indique la dernière version. Le droit
          français s&apos;applique.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
