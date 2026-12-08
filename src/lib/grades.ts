export type LetterGrade = 'A' | 'B' | 'C' | 'D' | 'F';

export interface ScoreRow {
  score: number;
  weight: number;
}

export interface WeightedResult {
  average: number;
  totalWeight: number;
}

/** Round a number to one decimal place, using standard half-up rounding. */
export function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

/** Format a number with exactly one decimal place. */
export function format1(value: number): string {
  return round1(value).toFixed(1);
}

/** Common 10-point letter scale: 90+ A, 80-89.9 B, 70-79.9 C, 60-69.9 D, below 60 F. */
export function letterGrade(percent: number): LetterGrade {
  const rounded = round1(percent);
  if (rounded >= 90) return 'A';
  if (rounded >= 80) return 'B';
  if (rounded >= 70) return 'C';
  if (rounded >= 60) return 'D';
  return 'F';
}

export interface EasyGraderResult {
  correct: number;
  percent: number;
  letter: LetterGrade;
}

/** Convert a question total and a wrong-answer count into a score. */
export function easyGrader(totalQuestions: number, wrongAnswers: number): EasyGraderResult | null {
  if (!Number.isFinite(totalQuestions) || !Number.isFinite(wrongAnswers)) return null;
  if (totalQuestions <= 0 || wrongAnswers < 0 || wrongAnswers > totalQuestions) return null;

  const correct = totalQuestions - wrongAnswers;
  const percent = round1((correct / totalQuestions) * 100);

  return {
    correct,
    percent,
    letter: letterGrade(percent),
  };
}

/**
 * The final-exam score needed to reach a target overall grade.
 * weightPercent is the share of the course grade that the final is worth.
 */
export function requiredFinalScore(
  currentGrade: number,
  targetGrade: number,
  weightPercent: number,
): number | null {
  if (!Number.isFinite(currentGrade) || !Number.isFinite(targetGrade) || !Number.isFinite(weightPercent)) {
    return null;
  }
  if (weightPercent <= 0 || weightPercent > 100) return null;

  const weight = weightPercent / 100;
  return (targetGrade - currentGrade * (1 - weight)) / weight;
}

/** Weighted average of score/weight rows, normalized by the weights that are present. */
export function weightedAverage(rows: ScoreRow[]): WeightedResult | null {
  const validRows = rows.filter(
    (row) => Number.isFinite(row.score) && Number.isFinite(row.weight) && row.weight > 0,
  );
  if (validRows.length === 0) return null;

  const totalWeight = validRows.reduce((sum, row) => sum + row.weight, 0);
  if (totalWeight <= 0) return null;

  const weightedPoints = validRows.reduce((sum, row) => sum + row.score * row.weight, 0);

  return {
    average: round1(weightedPoints / totalWeight),
    totalWeight: round1(totalWeight),
  };
}

export interface FinalGradeResult {
  finalGrade: number;
  letter: LetterGrade;
}

/** Forward calculation: current grade plus the final exam estimate. */
export function finalGrade(
  currentGrade: number,
  weightPercent: number,
  finalEstimate: number,
): FinalGradeResult | null {
  if (!Number.isFinite(currentGrade) || !Number.isFinite(weightPercent) || !Number.isFinite(finalEstimate)) {
    return null;
  }
  if (weightPercent < 0 || weightPercent > 100) return null;

  const weight = weightPercent / 100;
  const result = round1(currentGrade * (1 - weight) + finalEstimate * weight);

  return {
    finalGrade: result,
    letter: letterGrade(result),
  };
}
