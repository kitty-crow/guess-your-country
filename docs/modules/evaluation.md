# evaluation

`EvaluationCase` contains an ISO country code, corrected settlement label,
categorised question answers and a positive sampling weight.

`evaluate(places, records)` replays the ranker against held-out responses.
It returns weighted top-one country accuracy, top-three country accuracy,
joint country/settlement accuracy, country abstention and the effective
sample size. The joint rate's approximate Wilson lower confidence bound
uses the effective sample size. Abstentions contribute zero to top-one
accuracy. The function has no side effects and throws for an empty sample.

Use a consented, population-representative sample with a documented
sampling design. The result cannot establish accuracy from synthetic cases.
