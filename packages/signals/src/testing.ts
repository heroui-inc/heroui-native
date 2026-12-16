type Link = { nextSub: Link | null };

/** Number of attached graph links, including inline slots pending cleanup. */
export function countSubscribers(source: { get(): unknown }): number {
  let head = (source as { subs?: Link | (() => void) | null }).subs;
  if (typeof head === 'function') return 1;
  let count = 0;
  while (head) {
    count++;
    head = head.nextSub;
  }
  return count;
}
