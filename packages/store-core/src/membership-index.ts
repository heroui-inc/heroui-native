export type Selection = string | readonly string[] | undefined;
const EMPTY: readonly string[] = [];

function values(selection: Selection): readonly string[] {
  if (typeof selection === 'string') return [selection];
  return selection ?? EMPTY;
}

/**
 * Keep arrays at the public boundary. For a known single toggle we already
 * know which key changed. For external arrays, compare membership once, not
 * once per selected row. Reorders and duplicate values don't flip a key.
 */
export function createMembershipIndex() {
  let hint:
    | { from: readonly string[]; to: readonly string[]; key: string }
    | undefined;
  let indexed: Selection;
  let index: Set<string> | undefined;

  function has(selection: Selection, key: string) {
    if (typeof selection === 'string' || selection === undefined) {
      return selection === key;
    }
    if (selection.length < 16) return selection.includes(key);
    if (!index || indexed !== selection) {
      indexed = selection;
      index = new Set(selection);
    }
    return index.has(key);
  }

  function changed(previous: Selection, next: Selection) {
    const toggle = hint;
    hint = undefined;
    if (toggle && toggle.from === previous && toggle.to === next) {
      if (index && indexed === previous) {
        // A hint identifies the edited key, not whether its last copy left.
        if (toggle.to.includes(toggle.key)) index.add(toggle.key);
        else index.delete(toggle.key);
        indexed = next;
      }
      return [toggle.key];
    }
    const before = values(previous);
    const after = values(next);
    if (before.length + after.length < 16) {
      index = indexed = undefined;
      return before.concat(after);
    }
    const oldSet = indexed === previous && index ? index : new Set(before);
    const newSet = new Set(after);
    const keys: string[] = [];
    oldSet.forEach((key) => {
      if (!newSet.has(key)) keys.push(key);
    });
    newSet.forEach((key) => {
      if (!oldSet.has(key)) keys.push(key);
    });
    index = newSet;
    indexed = next;
    return keys;
  }

  return {
    has,
    changed,
    // Controlled parents may reject, clone, or replace a request. Only use
    // this hint if both accepted snapshots are the exact requested pair.
    hintToggle(from: readonly string[], to: readonly string[], key: string) {
      hint = { from, to, key };
    },
  };
}
