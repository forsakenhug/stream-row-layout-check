/**
 * Assert a vertical transcript has the rendered rows, in its expected order.
 * rowIds is the expected subset for this sample, not the whole virtual list.
 */
export function checkRows(root, rowIds, {tolerance = 0.5} = {}) {
  if (!Array.isArray(rowIds) || !rowIds.length || rowIds.some(id => typeof id !== 'string' || !id)
      || new Set(rowIds).size !== rowIds.length || !Number.isFinite(tolerance) || tolerance < 0) {
    throw new TypeError('Expected unique, nonempty row IDs and a nonnegative finite tolerance');
  }
  const rendered = new Map(), problems = [];
  for (const row of root.querySelectorAll('[data-transcript-row]')) {
    const r = row.getBoundingClientRect();
    if (r.height <= 0 || r.width <= 0 || getComputedStyle(row).visibility !== 'visible') continue;
    const id = row.getAttribute('data-transcript-row');
    if (rendered.has(id)) problems.push({kind: 'duplicate', id});
    else rendered.set(id, r);
  }
  let previous;
  for (const id of rowIds) {
    const rect = rendered.get(id);
    if (!rect) {
      problems.push({kind: 'missing', id});
      continue;
    }
    if (previous) {
      const displaced = previous.rect.bottom - rect.top;
      if (displaced > tolerance) {
        problems.push({
          kind: rect.top < previous.rect.top - tolerance ? 'out-of-order' : 'overlap',
          before: previous.id, after: id, displaced
        });
      }
    }
    previous = {id, rect};
  }
  return problems;
}
