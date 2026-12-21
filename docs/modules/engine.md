# engine

rankCountries normalises weighted answers over the complete country index. nextQuestion selects an unused question with highest weighted variance; canGuess checks a conservative stopping condition. guessCity uses known trait evidence or a capital baseline.

`Place` contains the ISO code, name and capital. `Answer` pairs a question ID with a value of zero, one half or one. `Rank` pairs a Place with its normalised score. `rankScore` reads a ranked score or zero when the requested rank is missing.
