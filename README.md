# Guess Your Country

A browser game that asks up to twenty indirect questions about where a player grew up. Players can choose an answer or write a short response. On-device MobileBERT MNLI checks every answer, including multiple choice. FLAN-T5 Small generates variable questions.

## Run locally

```sh
git clone --recurse-submodules https://github.com/kitty-crow/guess-your-country.git
cd guess-your-country
bun install
bun run typecheck
bun run test
bun run build
bun vendor/pages/src/serve.ts site
```

## How it works

CountryStateCity supplies the country and city index. The UN WUP 2025 catalogue adds the 3,000 largest urban centres, with weak urban extent, density and seasonal daylight traits, plus historical climate evidence. The ranker maintains a joint distribution over country and settlement hypotheses, including a country-only candidate for unprofiled settlements. Each question is a probabilistic binary split; the next trait maximises expected information gain. MobileBERT measures support for both branches and updates the distribution. The visible evidence summary reports the actual change in geographical profile support.

FLAN-T5 Small samples a question about the selected trait. The worker checks the wording for direct origin cues and tests semantic consistency in both directions with MobileBERT. Rejected wording or generation failures use a variable phrasing of the original question. Both quantised models are downloaded from Hugging Face, cached by the browser and executed on a dedicated WASM worker.

[Coverage and release criteria](docs/settlement-coverage.md) describes the labelled evaluation. The profiles and scores remain experimental.

## Settlement evidence

The build writes a local XML evidence corpus with cited Wikipedia revisions and an SHA-256 manifest. A pinned metro catalogue and historical climate maps supply dated facts; deployment refreshes use MobileBERT NLP on changed articles. A committed distilled baseline supports offline builds; the persistent cache skips unchanged data. See [corpus and feedback](docs/settlement-corpus.md).

## Deployment

The workflow runs on the KittyWin self-hosted runner and builds JavaScript artefacts from strict TypeScript, compiles HTML from `templates/` with the pinned Pages submodule, checks and deploys the resulting `site/` artefact. Select GitHub Actions as the Pages source in repository settings. Private submodules may require a repository Actions secret called `SUBMODULE_TOKEN` with read access to all submodules.

Code Guards requires Python 3.12 and the native CPU inference dependencies in `.github/requirements-code-guards.txt`. It is pinned in `vendor/code-guards` and runs all guards with strict mode, tests included and progress enabled.

```sh
python -m pip install -r .github/requirements-code-guards.txt
cd vendor/code-guards
bun install
cd ../..
bun run guards
```

## Optional feedback

Set an HTTPS endpoint in `feedback.json` to enable an unchecked opt-in control. POST requests use JSON with schema version, app version, question IDs and numeric model-derived evidence scores, three guesses, and the voluntarily supplied correct country code and city. No raw answer, precise address, cookies or account identifier is sent. The server must allow the Pages origin through CORS, validate and rate-limit payloads, and support deletion and retention policies. Nothing is uploaded if no endpoint is configured or consent is unchecked. The feedback import produces a smoothed aggregate snapshot for use by subsequent builds; see the corpus and feedback documentation.

## Data and licences

Geographic data: [CountryStateCity](https://github.com/kitty-crow/countrystatecity), ODbL-1.0 © dr5hn. Models: [MobileBERT MNLI ONNX](https://huggingface.co/Xenova/mobilebert-uncased-mnli) and [FLAN-T5 Small ONNX](https://huggingface.co/Xenova/flan-t5-small). Static React rendering helpers are sourced from [kittycrypto-gg/website](https://github.com/kittycrypto-gg/website).

See [module documentation](docs/index.md).
