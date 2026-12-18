import { describe, expect, it, vi } from 'vitest';

import { createEmitter } from './emitter.js';

interface Events extends Record<string, unknown> {
  saved: { id: string };
  closed: undefined;
}

describe('createEmitter', () => {
  it('calls listeners with the payload, in registration order', () => {
    const emitter = createEmitter<Events>();
    const calls: string[] = [];
    emitter.on('saved', ({ id }) => calls.push(`a:${id}`));
    emitter.on('saved', ({ id }) => calls.push(`b:${id}`));

    emitter.emit('saved', { id: '42' });

    expect(calls).toEqual(['a:42', 'b:42']);
  });

  it('does nothing when an event has no listeners', () => {
    const emitter = createEmitter<Events>();
    expect(() => {
      emitter.emit('closed', undefined);
    }).not.toThrow();
  });

  it('removes a listener with the function returned by on()', () => {
    const emitter = createEmitter<Events>();
    const listener = vi.fn();
    const stop = emitter.on('saved', listener);

    stop();
    emitter.emit('saved', { id: '1' });

    expect(listener).not.toHaveBeenCalled();
    expect(emitter.listenerCount('saved')).toBe(0);
  });

  it('removes a listener with off(), and ignores unknown listeners', () => {
    const emitter = createEmitter<Events>();
    const kept = vi.fn();
    const removed = vi.fn();
    emitter.on('saved', kept);
    emitter.on('saved', removed);

    emitter.off('saved', removed);
    emitter.off('closed', vi.fn());
    emitter.emit('saved', { id: '1' });

    expect(kept).toHaveBeenCalledOnce();
    expect(removed).not.toHaveBeenCalled();
    expect(emitter.listenerCount('saved')).toBe(1);
  });

  it('lets a listener unsubscribe while the event is being emitted', () => {
    const emitter = createEmitter<Events>();
    const second = vi.fn();
    const stop = emitter.on('saved', () => {
      stop();
    });
    emitter.on('saved', second);

    emitter.emit('saved', { id: '1' });

    expect(second).toHaveBeenCalledOnce();
    expect(emitter.listenerCount('saved')).toBe(1);
  });

  it('clears the listeners of one event or of all events', () => {
    const emitter = createEmitter<Events>();
    emitter.on('saved', vi.fn());
    emitter.on('closed', vi.fn());

    emitter.clear('saved');
    expect(emitter.listenerCount('saved')).toBe(0);
    expect(emitter.listenerCount('closed')).toBe(1);

    emitter.clear();
    expect(emitter.listenerCount('closed')).toBe(0);
  });
});
