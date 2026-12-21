# learning

`Observation` contains a count and sum of yes-evidence weights.
`TraitCounts` indexes observations by question. `LearnedProfiles`
contains country and settlement groups; `learned` is the bundled aggregate.
`learnFeedback(records, countries)` validates labelled sessions and
aggregates by verified origin, excluding ambiguous city names and neutral
answers. Groups below ten observations are omitted. `learnedTrait`
updates a baseline using twenty prior pseudo-observations and clamps the
result to the engine's trait range.
