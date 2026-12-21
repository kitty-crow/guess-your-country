# corpus-cache

`CacheEntry` records the article title, country, revision, article SHA,
extractor SHA, evidence SHA and extracted traits. `Manifest` indexes
entries by settlement ID. `sha` computes SHA-256; `writeChanged` writes
atomically only when bytes differ. `readManifest` verifies cached
evidence hashes and merges the committed baseline with the local manifest; `saveManifest` serialises entries in stable order.
`mergeManifests` preserves baseline entries missing from older runner caches and prefers the active extractor and then newer revisions.
`saveSnapshot` writes the validated baseline in stable order.
`cachedRevision` tests the revision and extractor identity;
`cachedContent` tests whether a changed revision has unchanged text.
