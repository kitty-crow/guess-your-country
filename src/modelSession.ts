// Retain a loaded model (and share an in-flight load) for the worker lifetime.
export function modelLoader<T>(factory: () => Promise<T>, retryFailedLoad = false): () => Promise<T> {
    let pending: Promise<T> | null = null;
    return () => {
        pending ??= Promise.resolve().then(factory).catch((error: Error) => {
            if (retryFailedLoad) pending = null;
            throw error;
        });
        return pending;
    };
}
