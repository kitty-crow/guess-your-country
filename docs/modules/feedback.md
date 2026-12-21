# feedback

makeFeedback constructs a versioned payload using only categorised answers and a volunteered correction. sendFeedback requires HTTPS and excludes credentials; transmission only occurs after opt-in.

`Feedback` is the versioned payload containing the corrected country, city, categorised answers and ranked country guesses.

The portal can export consented schema-1 payloads to the learning importer. The aggregate contains counts and scores instead of individual records.
