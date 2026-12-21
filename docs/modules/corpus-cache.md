# corpus-cache

`CacheEntry` records the article title, country, revision, article SHA,
extractor SHA, evidence SHA and extracted traits. `Manifest` indexes
entries by settlement ID. `sha` computes SHA-256; `writeChanged` writes
atomically only when bytes differ. `readManifest` verifies cached
evidence hashes; `saveManifest` serialises entries in stable order.
`cachedRevision` tests the revision and extractor identity;
`cachedContent` tests whether a changed revision has unchanged text.
