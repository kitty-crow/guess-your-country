# evidence

`AnswerSource` identifies the selected or written response.
`HypothesisEvidence` contains both entailment scores and the soft branch
weight. `interpretEvidence(yesScore, noScore, source)` converts independent
scores to a value between zero and one. Skips, conflicting choices and
ambiguous scores yield 0.5. Written evidence has a narrower margin threshold
so clear but partial support can produce a smaller ranking adjustment.
