# questionWording

`wordingPrompt(question)` constructs the generator instruction.
`eligibleWording(value, forbidden)` requires one standalone question with a natural opening and rejects preambles, lists, wrappers, answer hints, multiple sentences and forbidden origin cues. `fallbackWording(question, random)` varies the
phrasing of the original trait when neural generation fails validation.

`forbiddenOrigins(places)` collects known country, capital and settlement names.
