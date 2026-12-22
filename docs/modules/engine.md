# engine

`Place` holds the ISO code, name, capital and geographical subregion.
`Answer` records the question ID and model-derived evidence (0–1). A value
of 0.5 leaves the primary trait unchanged. `EnrichedAnswer` includes related traits. `observations` deduplicates them and prioritises direct evidence.

- `Hypothesis` pairs a place with a settlement or a country-only candidate and prior weight.
- `HypothesisRank` contains a hypothesis and normalised score.
- `hypotheses(places)` builds the candidate set with equal country priors.
- `branchProbability(hypothesis, questionId)` maps the available trait to a likelihood between 0.21 and 0.79.
- `rankHypotheses(places, answers)` applies each answer's soft likelihood to the candidates.
- `Rank` holds a place and its score; `rankCountries` sums the joint distribution by country.
- `BinarySplit` contains the question, branch masses, conditional distributions and expected information gain.
- `splitHypotheses(rows, question)` calculates a yes/no decision node.
- `nextSplit(ranks, answers)` selects the unused trait with greatest information gain above 0.001 bits, increasingly weighting settlement distinctions once a country clearly leads; `nextQuestion` returns its question.
- `rankScore` reads a ranked score, returning zero for an absent rank.
- `CityRank` contains a settlement and conditional score; `rankCities` ranks settlements within a country.
- `CityPrediction` contains ranked candidates, unprofiled score mass and a confidence status. `cityPrediction` always returns up to three ranked named candidates if profiles exist, plus unprofiled mass and a confidence status. Exact city score ties are ordered by population without altering the scores.
- `guessCity` requires a sufficiently separated settlement for early stopping and the conservative benchmark; it does not determine whether to show a final city candidate.
- `canGuess` checks the early stopping thresholds for country and city.
- `EvidenceTrace` contains supported and weakened countries and supported subregions; `traceEvidence` calculates these from the change in posterior country scores.

National traits serve as a fallback for missing local traits. A missing
national trait yields equal branch likelihoods.

The initial likelihood incorporates source-derived traits and a smoothed feedback aggregate when available.
