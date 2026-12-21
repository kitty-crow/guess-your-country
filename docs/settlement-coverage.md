# Settlement coverage and release criteria

The initial catalogue is the 500 most populous urban centres in the UN DESA
World Urbanization Prospects 2025 mid-year city data. These are harmonised
urban areas rather than administrative municipalities. A town inside one of
these areas is not automatically a separate city-level label.

Source: United Nations, Department of Economic and Social Affairs, Population
Division (2025), World Urbanization Prospects: The 2025 Revision, Online
Edition. [Downloads](https://population.un.org/wup/downloads/?tab=Cities).
The original compressed CSV SHA-256 and source URL are retained in the
generated catalogue. Population figures are converted from thousands.

```sh
bun scripts/import-settlements.ts /path/to/WUP2025-DB-DEGURBA-Cities-Population-Surface-Data.csv.gz
```

| Phase | Rank range | Cumulative settlements | Cumulative population | Approximate global share |
|---|---|---:|---:|---:|
| 1 | 1–100 | 100 | 1,041,301,406 | 12.7% |
| 2 | 101–300 | 300 | 1,570,142,109 | 19.1% |
| 3 | 301–500 | 500 | 1,829,324,942 | 22.3% |

The denominator is the UN's rounded 2025 global population of 8.2 billion.
At least 1,598 urban centres from the same dataset are needed to reach 30%
resident coverage. The complete city dataset covers about 45% of people;
smaller towns and rural areas are necessary for 50%.

## Candidate coverage versus inference

All 500 ranked settlements are candidates, and existing smaller experimental
profiles remain available. UN city identifiers are stable within this
release. The import includes measured population, area and population
density. Area and density supply only weak evidence for two indirect
questions; city traits are not invented from nationality, population size or
regional stereotypes. Existing experimental traits have not been validated.
Missing traits are neutral. Country-level aggregation of these two
observations is deliberately attenuated to avoid treating all inhabitants
as urban. Country evidence for the 127 countries and territories in this
catalogue is incomplete.

The city scorer abstains when evidence is weak or tied, rather than presenting
a capital or the largest city as an inferred result. Most new cities cannot
yet be uniquely distinguished from their two weak features alone. The adaptive
question policy also considers within-country variation.

## Research phases

For the top 100 first, then ranks 101–300, then ranks 301–500, add independently
sourced, time-aware city and country evidence (transport access, climate and
snow, water and electrical reliability, housing and school arrangements).
Record data source, year, geographic resolution and coverage for each
indicator. Do not substitute national averages for local behaviour without
explicitly weakening confidence. Publish neither synthetic labels nor
population counts as measured guessing accuracy. Further expand to smaller
settlements to achieve the coverage target.

## Hold-out evaluation and release

Use a separate, consented, human-labelled hold-out sample. Keep it out of
source control and training data. Sample from the world population, including
people who grew up outside large cities; use a documented representative
sampling design and positive sampling weights. No names, personal
identifiers or free-text answers are required.

Each JSON array member has the following fields:

```json
{
  "country": "JP",
  "city": "Tokyo",
  "weight": 1,
  "answers": [
    { "questionId": "train", "value": 1 }
  ]
}
```

This is an input shape, not a test participant. Answers must be the actual
categorised choices from a played session, in order. Use agreed settlement
labels or aliases, including people outside the catalogue, and do not drop
hard cases or shorten labels to the predicted city. The evaluator reports
weighted country top-1, country top-3, exact joint country/city top-1 and
country abstention. Abstentions count as incorrect for top-1 metrics.
A Wilson interval using effective sample size is a rough diagnostic;
a clustered/stratified sample requires a design-aware interval too.

```sh
bun scripts/evaluate.ts /path/to/held-out-labels.json
bun scripts/evaluate.ts /path/to/held-out-labels.json --release
```

The release-mode command fails unless catalogue share is at least 30%, the
effective sample size is at least 300, and the estimated lower 95% bound on
joint accuracy is at least 30%. The stretch target is 50%. A pass does not
certify representative sampling; review the sampling protocol separately.
Country-only performance is reported separately and must not be confused
with exact city accuracy.

This is an experimental development branch; do not publish it as a
validated release before the release criteria have been met.
