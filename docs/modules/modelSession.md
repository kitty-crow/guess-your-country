# modelSession

`modelLoader` returns a lazy accessor retaining one model preparation promise
per worker. Concurrent and subsequent requests reuse it. Optional model load
failures are retained for the session; required models can retry failed
initialisation. Inference errors do not invalidate a successful load.
