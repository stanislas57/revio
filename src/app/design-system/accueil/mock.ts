/** Invented figures for the home prototypes: nothing here comes from the database. */
export const MOCK = {
  name: "Léa",
  level: { number: 4, name: "Révisionniste", xp: 340, next: 500, percent: 68 },
  streak: { days: 6, best: 9 },
  sessions: { count: 12, label: "8 h 20" },
  friends: { count: 3, studying: 1 },
  notes: { average: "13,8", goal: "14", subjects: 4 },
  exam: { title: "DS de Maths", inDays: 3 },
} as const;
