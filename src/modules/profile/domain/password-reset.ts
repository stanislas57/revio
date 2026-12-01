/** Password reset: constants shared by the pages, the actions and the recovery route. */

export const FORGOT_PASSWORD_PATH = "/mot-de-passe-oublie";
export const NEW_PASSWORD_PATH = "/nouveau-mot-de-passe";
/** Target of the e-mailed link. Must be in Supabase's redirect URL allow list, exactly. */
export const RECOVERY_CALLBACK_PATH = "/auth/recuperation";

/** Same text whether the account exists or not, and whether Supabase accepted the request or not. */
export const RESET_REQUESTED_MESSAGE =
  "Si un compte existe avec cette adresse, tu vas recevoir un e-mail avec un lien de réinitialisation. " +
  "Ouvre-le dans ce même navigateur, sur cet appareil, et vérifie tes indésirables. " +
  "Rien reçu ? Attends quelques minutes avant de réessayer.";

/**
 * Off by default: Supabase's built-in e-mail service only writes to the project team, so the screens must not
 * promise an e-mail until a real sender is configured (see README, « Mot de passe oublié »).
 */
export function isPasswordResetEnabled(value: string | undefined): boolean {
  return value === "true";
}
