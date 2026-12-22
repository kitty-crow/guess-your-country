# model

The dedicated worker loads quantised MobileBERT MNLI and FLAN-T5 Small.
MobileBERT checks both hypotheses for every response, using the same pinned model revision as corpus distillation. FLAN-T5 samples
wording for the selected trait; MobileBERT tests bidirectional entailment.
Written responses use full three-class NLI probabilities rather than dropping
the neutral class. See [written evidence](writtenEvidence.md).

`ModelRequest` distinguishes initial model preparation, answer analysis and question generation. The start-game action loads and warms up both models sequentially, reusing the same pipelines for subsequent requests. If the optional question model fails, the game uses varied fallback wording; the required answer model must initialise successfully before play.
`ModelEvent` carries progress, startup readiness, evidence, generated wording or an error.
Both models are retained in one worker for the page lifetime. Loading progress
can represent browser-cache reads rather than network transfers. Progress messages mark hypothesis analysis as ready only after the classifier has loaded; the UI hides the upcoming hypotheses during model preparation and question generation.
Request IDs and serial inference prevent cancelled responses from updating the game.
Generation failures use the original question with varied phrasing;
answer-analysis failures require retry.

The Pages artefact supplies the ONNX WebAssembly runtime. One WASM thread
allows execution without cross-origin isolation.

The worker re-exports `AnswerSource`, `HypothesisEvidence` and `AnswerEvidence` from [evidence](evidence.md). `AnswerEvidence` is the answer result consumed by the UI: it carries the primary hypothesis scores and a list of additional supported geographical traits. Multiple-choice answers have an empty list; written answers test unasked traits with progress updates.
