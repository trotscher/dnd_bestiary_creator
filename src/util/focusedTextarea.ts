/**
 * Track the last focused textarea in the plugin.
 * The tag toolbar uses this to know where to insert tags.
 */
let _lastFocused: HTMLTextAreaElement | null = null;

export function setFocusedTextarea(el: HTMLTextAreaElement): void {
  _lastFocused = el;
}

export function getFocusedTextarea(): HTMLTextAreaElement | null {
  return _lastFocused;
}

/** Attach focus/blur listeners to a textarea and register it globally. */
export function trackFocus(el: HTMLTextAreaElement): () => void {
  const onFocus = (): void => { _lastFocused = el; };
  el.addEventListener("focus", onFocus);
  return () => {
    el.removeEventListener("focus", onFocus);
    if (_lastFocused === el) _lastFocused = null;
  };
}
