import { redirect } from "next/navigation";
import { HOME_PATH } from "@/lib/routes";

/** The old home: variant B opens on Notes (D-90). Kept so old links and bookmarks still land somewhere. */
export default function AccueilPage() {
  redirect(HOME_PATH);
}
