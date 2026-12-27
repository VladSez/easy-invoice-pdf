const cheerListeners = new Set<() => void>();

/** Has the snowman, if it is there, cheer for an invoice that was just downloaded. */
export function cheerForInvoice() {
  for (const listener of cheerListeners) {
    listener();
  }
}

/** @returns A function that removes the listener. */
export function subscribeToCheers(listener: () => void) {
  cheerListeners.add(listener);

  return () => {
    cheerListeners.delete(listener);
  };
}
