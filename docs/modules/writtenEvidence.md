# writtenEvidence

`writtenPremise` keeps complete user statements separate from the question.
Short answer fragments receive question context. `writtenHypotheses` supplies
the model's claims, with explicit complementary snowfall hypotheses.

`nliProbabilities` normalises all three logits from the pinned MobileBERT
model, retaining the neutral class in the denominator. `writtenSupport`
calculates continuous evidence; contradiction of an explicit complementary
claim supports its opposite. Other claims require entailment.
`analyseWritten` evaluates the primary trait and remaining candidate traits, reporting progress and retaining up to four strongly supported independent observations.
