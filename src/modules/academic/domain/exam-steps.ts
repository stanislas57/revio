/**
 * « Ajouter un examen » one question at a time (D-81): the kind, the subject (optional), the day, then the hour
 * (optional). Pure rules of the stepper, used by `exam-adder.tsx`: which questions are answered, when « Continuer »
 * and « Retour » show, which answers are given back as buttons, and when the exam can be added.
 */

export const STEP_TITLES = ["Quel examen ?", "Quelle matière ?", "Quel jour ?", "Quelle heure ?"] as const;
export const LAST_STEP = STEP_TITLES.length - 1;

export type ExamAnswers = {
  kind: string | null;
  /** Null when no subject is chosen (« Sans matière »). */
  subjectName: string | null;
  /** The chosen day as shown (« Mardi 8 décembre »), null when none yet. */
  dayLabel: string | null;
};

/** Whether the question `step` has an answer that lets the person move on: the subject and the hour are optional. */
export function stepAnswered(step: number, answers: Pick<ExamAnswers, "kind" | "dayLabel">): boolean {
  if (step === 0) return answers.kind !== null;
  if (step === 2) return answers.dayLabel !== null;
  return step === 1 || step === 3;
}

/** « Continuer » shows on an answered question that is not the last one. */
export function canContinue(step: number, answers: Pick<ExamAnswers, "kind" | "dayLabel">): boolean {
  return step < LAST_STEP && stepAnswered(step, answers);
}

/** « Retour » shows from the second question on. */
export const canGoBack = (step: number): boolean => step > 0;

/** The answers above the current question, as buttons to go back to them (index = the question they answer). */
export function givenAnswers(
  step: number,
  answers: ExamAnswers,
): { index: number; title: string; answer: string }[] {
  const all = [answers.kind ?? "Examen", answers.subjectName ?? "Sans matière", answers.dayLabel];
  return all
    .slice(0, Math.max(0, Math.min(step, all.length)))
    .flatMap((answer, index) => (answer === null ? [] : [{ index, title: STEP_TITLES[index]!, answer }]));
}

/** « Ajouter l'examen » works as soon as a kind and a day are chosen, wherever the person is in the steps. */
export function examReady(answers: Pick<ExamAnswers, "kind" | "dayLabel">): boolean {
  return answers.kind !== null && answers.dayLabel !== null;
}
