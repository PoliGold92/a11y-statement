/**
 * A listener for an event whose payload has type `T`.
 */
export type Listener<T> = (payload: T) => void;

/**
 * A minimal, typed event emitter with no runtime dependencies.
 *
 * It is an example of the kind of framework-agnostic code a Rosetta library ships:
 * Angular can wrap it in an Observable or a signal, React in `useSyncExternalStore`.
 */
export interface Emitter<Events extends Record<string, unknown>> {
  /** Registers a listener and returns a function that removes it. */
  on<K extends keyof Events>(event: K, listener: Listener<Events[K]>): () => void;
  /** Removes a listener. Does nothing if it was not registered. */
  off<K extends keyof Events>(event: K, listener: Listener<Events[K]>): void;
  /** Calls every listener of `event`, in registration order. */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void;
  /** Removes every listener of `event`, or of all events when called without arguments. */
  clear(event?: keyof Events): void;
  /** The number of listeners registered for `event`. */
  listenerCount(event: keyof Events): number;
}

/**
 * Creates a new {@link Emitter}.
 *
 * @example
 * ```ts
 * const emitter = createEmitter<{ saved: { id: string } }>();
 * const stop = emitter.on('saved', ({ id }) => { console.log(id); });
 * emitter.emit('saved', { id: '42' });
 * stop();
 * ```
 */
export function createEmitter<Events extends Record<string, unknown>>(): Emitter<Events> {
  const listeners = new Map<keyof Events, Set<Listener<never>>>();

  const off = <K extends keyof Events>(event: K, listener: Listener<Events[K]>): void => {
    const set = listeners.get(event);
    if (!set) return;
    set.delete(listener);
    if (set.size === 0) listeners.delete(event);
  };

  return {
    on(event, listener) {
      let set = listeners.get(event);
      if (!set) {
        set = new Set();
        listeners.set(event, set);
      }
      set.add(listener);
      return () => {
        off(event, listener);
      };
    },
    off,
    emit(event, payload) {
      const set = listeners.get(event);
      if (!set) return;
      for (const listener of [...set] as Listener<typeof payload>[]) {
        listener(payload);
      }
    },
    clear(event) {
      if (event === undefined) listeners.clear();
      else listeners.delete(event);
    },
    listenerCount(event) {
      return listeners.get(event)?.size ?? 0;
    },
  };
}
