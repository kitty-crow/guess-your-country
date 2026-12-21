# Settlement corpus and feedback

## Wikipedia enrichment

The starting corpus is derived from Wikimedia contributors' [List of metro systems, revision 1392688347](https://en.wikipedia.org/w/index.php?title=List_of_metro_systems&oldid=1392688347) (CC BY-SA 4.0). The JSON stores factual opening years for matched UN settlements. Regenerate it from the saved revision HTML:

```sh
bun scripts/import-metro-corpus.ts /path/to/metro-revision.html
```

Metro openings before 2001 and 2011 produce weights of 0.55 and 0.3 respectively. A recent opening, missing listing or unmatched city provides no evidence of childhood use.

The build generates `dist/settlement-corpus.xml` and a SHA-256 manifest with the catalogue size, settlement count and population associated with source-derived evidence. Deployment builds query the English Wikipedia Action API for 1,600 settlements; manual runs can refresh 100, 300, 500, 1,000 or 1,600. The first phase may take considerable time. For each article, MobileBERT MNLI checks snow and rail statements from the relevant sentences. The country must appear in the lead, disambiguation pages are excluded, and conflicting or weak results are discarded. NLP-derived weights are capped at ±0.25; a network's existence is not proof of regular use. The XML records the article revision and source year.

```sh
bun run bundle
bun scripts/build-corpus.ts --refresh 100
bun scripts/build-corpus.ts --refresh 300
bun scripts/build-corpus.ts --refresh 500
bun scripts/build-corpus.ts --refresh 1000
bun scripts/build-corpus.ts --refresh 1600
bun scripts/build-corpus.ts --snapshot
```

The cache under `.cache/wikipedia-corpus` stores revision, article content SHA-256, extractor SHA-256 and evidence SHA-256 by UN settlement ID. Revision checks are batched; unchanged revisions bypass the download and inference. Changed revisions with identical text reuse the inference result. The extractor hash covers code (with LF checkouts), pinned MobileBERT revision and Transformers version, independent of machine-specific paths. An optional local model override is verified against the pinned file hashes before inference. The explicit snapshot command records the validated checkpoint for source control. The committed baseline at `src/data/wikipedia-cache.json` is merged with the restored cache, retaining missing records and newer revisions. XML is written only when its hash differs or the artefact is absent. Refreshes checkpoint every twenty settlements and on exit. Requests are paced at one per second, with bounded retries respecting Retry-After. Resume an interrupted batch using `--from` with the next rank. Actions restores and saves the manifest and model files across deployments, including when refresh fails. The browser reads the XML from Pages rather than querying Wikipedia.

The expansion checkpoint through rank 1,123 contains 1,094 revision records and 383 NLP-derived traits for 300 settlements. With 115 dated metro traits, the XML contains 498 parameters covering 324 settlements. The transport-only extractor fingerprint migration preserved the earlier results. Missing articles, rejected matches and articles with no decisive statements remain neutral.

Wikipedia article text is processed at build time and is not published. Source URLs identify the contributors and revision for each distilled fact; consult the linked pages under CC BY-SA 4.0. Citizen experiences require validation separately from reference facts.

## Feedback training

The optional HTTPS portal receives schema-1 session payloads containing a volunteered correction and numeric evidence per question. The portal must validate, deduplicate, rate-limit and honour consent withdrawal. Export deduplicated consented sessions as a JSON array outside source control.

```sh
bun scripts/learn-feedback.ts /path/to/consented-training-export.json
```

This replaces the aggregate snapshot using the full training export. Country and unambiguously matched city traits accumulate independently. Neutral answers are excluded and a question needs at least ten observations in a group before the aggregate is published. The engine blends each aggregate with twenty prior pseudo-observations. It ranks with the learned snapshot on subsequent builds. The portal is not configured yet; submissions do not train the deployed page in real time. Hold-out evaluation must use sessions excluded from training. Review selection bias, model interpretation errors, temporal changes and abuse before promoting a snapshot.
