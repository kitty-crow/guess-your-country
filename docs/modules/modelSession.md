# modelSession

`modelLoader` returns a lazy accessor retaining one model preparation promise
per worker. Concurrent and subsequent requests reuse it. Optional model load
failures are retained for the session; required models can retry failed
initialisation. Inference errors do not invalidate a successful load.

`prepareModels` loads the required answer model first and awaits preparation
of the optional question model. It returns whether question preparation
succeeded; a required answer-model preparation failure rejects the request.
