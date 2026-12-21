# settlements

The 2025 UN city catalogue supplies ranked population, urban area and density
for the 500 largest settlements.

- `settlements` contains the official rows, including the UN city identifier
  and ISO country code. `settlementCoverage` contains cumulative population
  totals for ranks 100, 300 and 500.
- `SettlementProfile` extends CitySeed with a stable candidate ID, country
  code and population. A population of zero marks a manually added candidate
  outside the UN selection.
- `cityNameKey(name)` returns a normalised alias for matching labels.
- `settlementProfiles(country)` returns the official rows for an ISO code plus
  specialist profiles that do not duplicate an official row.
- `settlementTendency(country, questionId)` returns an attenuated,
  population-weighted mean of the urban traits.

Area and density thresholds produce weak proxy evidence, with a weight of
0.35, for extent and crowding questions. Unknown traits score zero. The
module performs no network requests and does not modify the source data.
See [coverage methodology](../settlement-coverage.md).
