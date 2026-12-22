# Settlement coverage and release criteria

The catalogue is the 3,000 most populous urban centres in the UN DESA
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
| 4 | 501–1,000 | 1,000 | 2,197,884,896 | 26.8% |
| 5 | 1,001–1,600 | 1,600 | 2,461,053,533 | 30.01% |
| 6 | 1,601–2,000 | 2,000 | 2,589,199,313 | 31.58% |
| 7 | 2,001–3,000 | 3,000 | 2,827,257,016 | 34.48% |

The denominator is the UN's rounded 2025 global population of 8.2 billion.
At least 1,598 urban centres from the same dataset are needed to reach 30%
resident coverage. The complete city dataset covers about 45% of people;
smaller towns and rural areas are necessary for 50%.

## Candidate coverage versus inference

All 3,000 ranked settlements are candidates, and existing smaller experimental
profiles remain available. UN city identifiers are stable within this
release. The import includes measured population, area, density and population-weighted latitude and longitude. Area, density and seasonal daylight variation supply weak evidence for three indirect questions.
The legacy experimental profiles lack survey validation.
Missing traits are neutral. Country evidence for the 168 countries and territories in this
catalogue is incomplete.

The final result shows the leading city candidates and their conditional scores, including the mass assigned to unprofiled places. Weak or tied scores are marked tentative; exact ties are ordered by population without changing scores. Early stopping and the conservative accuracy benchmark still require strong city evidence. Most new cities cannot yet be uniquely distinguished from these weak physical and infrastructure features alone. Binary split selection emphasises information gain among the leading country’s settlements once that country has a sufficiently clear lead.

## Research phases

Across the seven phases, add independently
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

Store the model-derived evidence scores in session order and retain the
participant’s original settlement label. The accuracy denominator includes
all sessions, including abstentions and origins outside the catalogue.
The evaluator reports weighted country top-1, country top-3, exact joint
country/city top-1 and country abstention.
The evaluator loads the same historical climate, dated metro and validated Wikipedia corpus as
an offline Pages build. A Wilson interval using effective sample size is a rough diagnostic;
a clustered/stratified sample requires a design-aware interval too.

```sh
bun scripts/evaluate.ts /path/to/held-out-labels.json
bun scripts/evaluate.ts /path/to/held-out-labels.json --release
```

Release mode exits nonzero below any threshold:

- Catalogue share: 30%.
- Effective sample size: 300.
- Lower 95% bound on joint accuracy: 30% (stretch target: 50%).

Review the sampling protocol before interpreting the confidence interval.
