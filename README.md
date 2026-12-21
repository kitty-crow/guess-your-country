# Guess Your Country

A browser game that asks up to twenty indirect questions about where a player grew up. Players can choose an answer or write a short response. An on-device MobileBERT MNLI model interprets free-text answers and asks the player to confirm the interpretation.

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

A pinned CountryStateCity submodule supplies the worldwide country index and region-by-region city lists, copied to the Pages artefact. An incomplete set of experimental country tendencies is used to update relative scores; the next question maximises disagreement among the remaining candidates. No country is excluded by missing seed data. The model classifies answers, not nationality. City estimates use a small city-profile bank or the capital as a baseline, so city-level accuracy is limited. Neither the seed tendencies nor the displayed scores are empirically calibrated.

MobileBERT is loaded in a dedicated browser worker on the first written response. The quantised weights are downloaded from Hugging Face and cached by the browser. The ONNX WebAssembly runtime is served from the Pages artefact. Multiple-choice play does not require the model.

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

Set an HTTPS endpoint in `feedback.json` to enable an unchecked opt-in control. POST requests use JSON with schema version, app version, question IDs and discrete answers, three guesses, and the voluntarily supplied correct country code and city. No raw answer, precise address, cookies or account identifier is sent. The server must allow the Pages origin through CORS, validate and rate-limit payloads, and support deletion and retention policies. Nothing is uploaded if no endpoint is configured or consent is unchecked. Collected labels can be used to estimate question likelihoods and expand city profiles; retraining is not automatic.

## Data and licences

Geographic data: [CountryStateCity](https://github.com/kitty-crow/countrystatecity), ODbL-1.0 © dr5hn. Model: [MobileBERT MNLI ONNX](https://huggingface.co/Xenova/mobilebert-uncased-mnli). Static React rendering helpers are sourced from [kittycrypto-gg/website](https://github.com/kittycrypto-gg/website).

See [module documentation](docs/index.md).
