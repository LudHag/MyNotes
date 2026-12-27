import "fake-indexeddb/auto";

// jsdom has no layout engine, so it does not provide ResizeObserver.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
