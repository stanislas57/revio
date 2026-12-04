import { redirect } from "next/navigation";

// « Mon village » became « Ma forêt » (D-69): the old address keeps working.
export default function VillageRedirect() {
  redirect("/profil/foret");
}
