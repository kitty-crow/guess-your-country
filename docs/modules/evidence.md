# evidence

`AnswerSource` identifies the response type. `HypothesisEvidence` holds the
entailment scores and branch weight. `interpretEvidence` uses the model's
agreement to weight selected statements without reversing their direction.
Written answers use continuous evidence; explicit skips stay neutral.
`TraitEvidence` identifies an independent characteristic and its weight.
`AnswerEvidence` includes additional traits identified in the written answer.
