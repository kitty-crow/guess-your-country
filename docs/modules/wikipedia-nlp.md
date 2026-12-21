# wikipedia-nlp

`ArticleTarget` contains a settlement ID, Wikipedia title and country.
`distilWikipedia` checks revision metadata in batches, downloads changed
extracts and applies quantised MobileBERT to transport and snowfall
statements. It caches the extracted traits by revision and content hash.
Article revisions and model revision are recorded for provenance.
