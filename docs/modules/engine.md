# engine

`rankCountries` normalises weighted answers over the complete country index.
`nextQuestion` selects an unused question based on weighted country variance
and within-country city variation. `canGuess` applies an early stopping rule.

`Place` contains the ISO code, name and capital. `Answer` pairs a question
ID with a value of zero, one half or one. `Rank` pairs a Place with its
normalised score. `rankScore` reads a ranked score or zero for a missing
rank.

`CityRank` pairs a SettlementProfile with its evidence score. Call
`rankCities(place, answers)` to obtain the candidate cities in descending
evidence order. `guessCity(place, answers)` returns a sufficiently separated
candidate or the string 'Not enough evidence'. It does not substitute the
capital when evidence is missing. Scores are experimental weights.
