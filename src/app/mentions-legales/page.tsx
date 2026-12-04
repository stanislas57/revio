import { LegalPage, LegalSection, legalMetadata } from "@/modules/legal/components/legal-page";
import { PUBLISHER, shown, shownAddress } from "@/modules/legal/domain/publisher";

export const metadata = legalMetadata("Mentions légales", "Qui édite et héberge Revio.", "/mentions-legales");

export default function LegalNoticePage() {
  return (
    <LegalPage title="Mentions légales">
      <LegalSection title="Éditeur">
        <ul>
          <li>Nom : {shown(PUBLISHER.name)}</li>
          <li>Adresse : {shownAddress(PUBLISHER)}</li>
          <li>Contact : {shown(PUBLISHER.contactEmail)}</li>
          <li>Directeur de la publication : {shown(PUBLISHER.director)}</li>
        </ul>
        {PUBLISHER.nonProfessional && (
          <p>
            Revio est édité à titre non professionnel par un particulier. Comme le permet la loi pour la
            confiance dans l&apos;économie numérique, son adresse n&apos;est pas publiée : ses coordonnées ont
            été communiquées à l&apos;hébergeur.
          </p>
        )}
      </LegalSection>

      <LegalSection title="Hébergement">
        <p>
          Site : Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis,{" "}
          <a href="https://vercel.com">vercel.com</a>.
        </p>
        <p>
          Base de données et connexion : Supabase Pte. Ltd., <a href="https://supabase.com">supabase.com</a>,
          données hébergées en Irlande.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
