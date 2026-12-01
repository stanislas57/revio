import { z } from "zod";
import { passwordIssues } from "./domain/password-policy";

const emailSchema = z.email({ error: "Adresse e-mail invalide." }).max(254);

/** Sign-in: no strength rule, so accounts created before the policy keep working. */
export const credentialsSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, { error: "Saisis ton mot de passe." })
    .max(200, { error: "Mot de passe trop long." }),
});

/** Sign-up: the password must satisfy the Revio password policy (see domain/password-policy.ts). */
export const signUpSchema = z
  .object({ email: emailSchema, password: z.string() })
  .superRefine(({ email, password }, ctx) => {
    const issues = passwordIssues(password, email);
    if (issues.length > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: `Mot de passe trop faible : ${issues.join(", ").toLowerCase()}.`,
      });
    }
  });

export const resetRequestSchema = z.object({ email: emailSchema });

/** New password after a reset: same policy as sign-up, typed twice. The e-mail comes from the session. */
export function newPasswordSchema(email?: string) {
  return z.object({ password: z.string(), confirmation: z.string() }).superRefine((value, ctx) => {
    const issues = passwordIssues(value.password, email);
    if (issues.length > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: `Mot de passe trop faible : ${issues.join(", ").toLowerCase()}.`,
      });
    } else if (value.password !== value.confirmation) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmation"],
        message: "Les deux saisies ne sont pas identiques.",
      });
    }
  });
}

export type Credentials = z.infer<typeof credentialsSchema>;

/** Both fields are optional (partial update); at least one must be present. */
export const profileUpdateSchema = z
  .object({
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9_]{3,24}$/, { error: "Pseudo : 3 à 24 caractères, minuscules, chiffres ou _." })
      .optional(),
    displayName: z.string().trim().max(60, { error: "Nom affiché : 60 caractères maximum." }).optional(),
  })
  .refine((v) => v.username !== undefined || v.displayName !== undefined, { error: "Rien à modifier." })
  .transform((v) => ({
    ...(v.username !== undefined ? { username: v.username } : {}),
    ...(v.displayName !== undefined ? { display_name: v.displayName } : {}),
  }));
