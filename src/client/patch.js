// Puts new HTML into an element but keeps every node that is still the same thing. Entrance animations, hover, focus and
// loaded pictures then survive a redraw: only something that is really new gets to make an entrance.
const STATE = /^(on|off|sel|nil|no|low|you|has|none|me)$/;
const key = n => n.nodeType !== 1 ? '#' + n.nodeType : [n.tagName, n.id, (n.getAttribute('class') || '').split(/\s+/).find(c => c && !STATE.test(c)) || '', n.dataset.p ?? n.dataset.card ?? n.dataset.build ?? n.dataset.r ?? ''].join('|');
function same(a, b) {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) if (name !== 'style' && !b.hasAttribute(name)) a.removeAttribute(name); // a style set while running (a turn timer) stays
  if ('live' in b.dataset && a.childNodes.length) return; // filled in by somebody else
  kids(a, b);
}
function kids(a, b) { // match first and drop what is gone, so that nothing which stays has to move (moving a node restarts its animation)
  const old = [...a.childNodes], keys = old.map(key), plan = [...b.childNodes].map(n => { const i = keys.indexOf(key(n)); if (i >= 0) keys[i] = null; return [n, old[i]]; });
  old.forEach((o, i) => { if (keys[i] !== null) o.remove(); }); let at = a.firstChild;
  for (const [n, o] of plan) { if (!o) { a.insertBefore(n, at); continue; } if (o === at) at = at.nextSibling; else a.insertBefore(o, at); same(o, n); }
}
export function patch(el, html) { const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content); }
