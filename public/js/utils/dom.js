/**
 * Small DOM helpers.
 *
 * XSS rule for the whole frontend: user-provided text (zone names,
 * descriptions, user names) is ALWAYS inserted with textContent via `el()`,
 * never with innerHTML. `escapeHtml()` exists for the rare places where a
 * library (Leaflet tooltips) needs an HTML string.
 */

/**
 * Create an element: el('a', { href: '/x', class: 'btn' }, 'text', childEl)
 * - attributes starting with "on" become event listeners (onclick: fn)
 * - string children become text nodes (safe)
 * - `dataset: {…}` sets data-* attributes
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'dataset') {
      Object.assign(node.dataset, value);
    } else if (key === 'class') {
      node.className = value;
    } else if (value === true) {
      node.setAttribute(key, '');
    } else {
      node.setAttribute(key, String(value));
    }
  }
  appendChildren(node, children);
  return node;
}

function appendChildren(node, children) {
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

/** Remove all children and append new ones. */
export function replaceChildren(node, ...children) {
  node.replaceChildren();
  appendChildren(node, children);
}

/** Escape text for use inside an HTML string. */
export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Read an integer query parameter (?id=5) or null. */
export function queryParamInt(name) {
  const value = Number.parseInt(new URLSearchParams(location.search).get(name), 10);
  return Number.isInteger(value) && value > 0 ? value : null;
}
