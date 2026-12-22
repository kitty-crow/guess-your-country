# feedback

`TrainingAnswer` contains a question ID, prompt, yes/no hypotheses, response type, model evidence scores and optional explicitly authorised written text. `trainingAnswer` constructs it, excluding text for all multiple-choice responses.

`Feedback` is the versioned consented payload containing the corrected country and city, categorised answers, country and city guesses and predicted result. `makeFeedback` constructs this payload after final consent. `sendFeedback` requires HTTPS, excludes credentials and returns the withdrawal receipt.

`ResultOutcome` identifies one anonymous completion or accuracy category. `sendResult` sends only the outcome to the separate statistics endpoint. `withdrawFeedback` sends a receipt to remove a previously submitted training record.

Only private, reviewed exports should be passed to the learning importer. The published aggregate contains counts and scores instead of individual records.

The client includes additional inferred traits in each training answer; the existing server schema retains the primary evidence and consented text.
