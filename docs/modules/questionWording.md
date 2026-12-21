# questionWording

`wordingPrompt(question)` constructs the generator instruction.
`eligibleWording(value, forbidden)` checks length, question count and
forbidden origin cues. `fallbackWording(question, random)` varies the
phrasing of the original trait when neural generation fails validation.

`forbiddenOrigins(places)` collects known country, capital and settlement names.
