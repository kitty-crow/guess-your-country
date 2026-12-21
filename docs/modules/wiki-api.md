# wiki-api

`wikiQuery` uses a serial Wikipedia Action API request stream paced at one
request per second. HTTP 429, 503 and Wikimedia maxlag responses trigger
bounded retries. `retryDelay` honours Retry-After and exponential backoff.
