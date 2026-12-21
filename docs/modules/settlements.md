# settlements

The 2025 UN city catalogue supplies ranked population, urban area, density and population-weighted latitude and longitude
for the 3,000 largest settlements.

- `settlements` contains the official rows, including the UN city identifier
  and ISO country code. `settlementCoverage` contains cumulative population
  totals for ranks 100, 300, 500, 1,000, 1,600, 2,000 and 3,000.
- `SettlementProfile` extends CitySeed with a stable candidate ID, country
  code and population. A population of zero marks a manually added candidate
  outside the UN selection.
- `cityNameKey(name)` returns a normalised alias for matching labels.
- `settlementProfiles(country)` returns the official rows for an ISO code plus
  specialist profiles that do not duplicate an official row.
- `settlementTendency(country, questionId)` returns an attenuated,
  population-weighted mean of the urban traits.

Extent, density and seasonal daylight traits use ±0.35 at the specified thresholds and zero otherwise. Daylight variation is calculated from latitude and the mean axial tilt (23.44°), with differences of two hours or less and 5.5 hours or more yielding opposing evidence.

[Coverage methodology](../settlement-coverage.md).

Source-derived traits from the generated corpus override experimental local traits.
