/** Text of the settings screen and of its validation errors. */

export type SettingsMessages = {
  title: string;
  description: string;
  timezone: string;
  timezoneHelp: string;
  goal: string;
  goalHelp: (min: number, max: number) => string;
  sharingLegend: string;
  autoPostTitle: string;
  autoPostHelp: string;
  shareSubjectTitle: string;
  shareSubjectHelp: string;
  shareByDefaultTitle: string;
  shareByDefaultHelp: string;
  liveStatusTitle: string;
  liveStatusHelp: string;
  allowJoinTitle: string;
  allowJoinHelp: string;
  save: string;
  saving: string;
  saved: string;
  appliesNext: string;
  errors: {
    goalNumber: string;
    goalInteger: string;
    goalMin: (min: number) => string;
    goalMax: (max: number) => string;
    timezoneUnknown: string;
    timezoneInvalid: string;
    invalid: string;
    outOfRange: string;
    unexpected: string;
  };
};

export const SETTINGS_MESSAGES: SettingsMessages = {
  title: "Réglages",
  description:
    "Privés : seuls toi et le serveur y avez accès. Ta matière n'est jamais partagée sans ton accord.",
  timezone: "Fuseau horaire",
  timezoneHelp: "Tes jours (série, objectif du jour) commencent et finissent à minuit dans ce fuseau.",
  goal: "Objectif du jour (minutes)",
  goalHelp: (min, max) =>
    `Entre ${min} et ${max} minutes. L'atteindre rapporte un bonus d'XP une fois par jour.`,
  sharingLegend: "Partage avec tes amis",
  autoPostTitle: "Publier mes séances dans le fil",
  autoPostHelp: "Quand une séance partagée se termine, elle apparaît dans le fil de tes amis.",
  shareSubjectTitle: "Montrer le nom de ma matière",
  shareSubjectHelp:
    "Désactivé par défaut : tes amis ne voient jamais ta matière sans ton accord. Tes notes ne sont jamais partagées.",
  shareByDefaultTitle: "Partager mes séances par défaut",
  shareByDefaultHelp:
    "À chaque nouvelle séance, la case « Partager avec mes amis » est cochée. Tu peux la décocher séance par séance.",
  liveStatusTitle: "Montrer « en révision » à mes amis",
  liveStatusHelp:
    "Désactivé : tes amis ne voient pas que tu révises en ce moment. Ils voient seulement les séances terminées que tu as partagées.",
  allowJoinTitle: "Accepter qu'on me rejoigne",
  allowJoinHelp:
    "Un ami qui te voit « en révision » peut lancer sa propre séance en même temps que la tienne. Tu es prévenu·e. Il ne voit pas ta matière.",
  save: "Enregistrer les réglages",
  saving: "Enregistrement…",
  saved: "Réglages enregistrés.",
  appliesNext: "Les réglages s'appliquent à ta prochaine séance terminée.",
  errors: {
    goalNumber: "L'objectif doit être un nombre.",
    goalInteger: "L'objectif doit être un nombre entier de minutes.",
    goalMin: (min) => `L'objectif doit être d'au moins ${min} minutes.`,
    goalMax: (max) => `L'objectif ne peut pas dépasser ${max} minutes.`,
    timezoneUnknown: "Fuseau horaire inconnu.",
    timezoneInvalid: "Fuseau horaire invalide.",
    invalid: "Réglages invalides.",
    outOfRange: "Réglage hors des valeurs autorisées.",
    unexpected: "Réponse inattendue du serveur.",
  },
};
