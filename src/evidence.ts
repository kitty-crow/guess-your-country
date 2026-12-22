export type AnswerSource = 'yes' | 'no' | 'written' | 'skip';

export interface TraitEvidence { questionId: string; value: number; }

export interface HypothesisEvidence {
    yes: number;
    no: number;
    value: number;
}

export interface AnswerEvidence extends HypothesisEvidence { related: readonly TraitEvidence[]; }

function bounded(score: number): number {
    if (!Number.isFinite(score)) return 0;
    return Math.max(0, Math.min(1, score));
}

// Entailment scores are independent, not calibrated location probabilities.
export function interpretEvidence(yesScore: number, noScore: number, source: AnswerSource): HypothesisEvidence {
    const yes = bounded(yesScore);
    const no = bounded(noScore);
    const difference = yes - no;
    const chosen = source === 'yes' ? .5 + Math.max(.2, difference / 2) : .5 - Math.max(.2, -difference / 2);
    const uncertain = Math.max(yes, no) < .15 || Math.abs(difference) < .04;
    const value = source === 'skip' ? .5 : source === 'written' ? (uncertain ? .5 : .5 + difference / 2) : chosen;
    return { yes, no, value };
}
