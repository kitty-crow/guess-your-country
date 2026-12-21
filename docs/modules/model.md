# model

Dedicated worker using quantised MobileBERT MNLI for answer interpretation. Progress messages are determinate when file transfer reports a percentage and indeterminate during execution. Model failures return to explicit answer choices.

`ModelRequest` contains the question and written answer. `ModelEvent` is a discriminated union of progress, classification result and failure events.

The Pages build copies the ONNX WebAssembly runtime next to the worker assets. The worker uses a single WASM thread to support ordinary Pages hosting without cross-origin isolation headers.
