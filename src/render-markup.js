// Keep the previous markup separate from the live DOM, where clocks and effects
// can update elements between renders.
const views = new WeakMap();
const actionKeys = [
  'data-invitation-id', 'data-bot-message', 'data-bot-id', 'data-game',
  'data-tournament-open', 'data-tournament-friend', 'data-custom-room',
  'data-custom-invite', 'data-custom-square', 'data-watch-square', 'data-square', 'data-piece',
  'data-scroll-region', 'data-select-pref', 'data-variant-detail', 'data-page',
  'data-settings-section', 'data-appearance-tab', 'data-pref', 'data-do'
];

function identity(node) {
  if (node.nodeType !== Node.ELEMENT_NODE) return String(node.nodeType);
  const key = node.getAttribute('data-render-key') ?? node.id;
  if (key) return JSON.stringify([node.localName, key]);
  const action = actionKeys.find(name => node.hasAttribute(name));
  const role = node.classList[0] ?? '';
  return JSON.stringify([node.localName, role, action, action && node.getAttribute(action)]);
}

function mount(node, nodes) {
  const live = node.cloneNode(false);
  nodes.set(node, live);
  for (const child of node.childNodes) live.appendChild(mount(child, nodes));
  return live;
}

function patch(live, old, next, previousNodes, nodes) {
  nodes.set(next, live);
  if (old.nodeType !== Node.ELEMENT_NODE) {
    if (old.nodeValue !== next.nodeValue && live.nodeValue !== next.nodeValue) {
      live.nodeValue = next.nodeValue;
    }
    return;
  }
  for (const attr of old.attributes) {
    if (!next.hasAttributeNS(attr.namespaceURI, attr.localName)) {
      live.removeAttributeNS(attr.namespaceURI, attr.localName);
    }
  }
  for (const attr of next.attributes) {
    if (attr.value !== old.getAttributeNS(attr.namespaceURI, attr.localName)
        && attr.value !== live.getAttributeNS(attr.namespaceURI, attr.localName)) {
      live.setAttributeNS(attr.namespaceURI, attr.name, attr.value);
    }
  }
  // Clock ticks can replace their text node before the next render.
  if (old.childNodes.length === 1 && old.firstChild.nodeType === Node.TEXT_NODE
      && live.childNodes.length === 1 && live.firstChild.nodeType === Node.TEXT_NODE) {
    previousNodes.set(old.firstChild, live.firstChild);
  }
  patchChildren(live, old, next, previousNodes, nodes);
  if (live instanceof HTMLInputElement) {
    if (old.value !== next.value && live.value !== next.value) live.value = next.value;
    if (live.checked !== next.checked) live.checked = next.checked;
  }
  if (live instanceof HTMLSelectElement && live.value !== next.value) live.value = next.value;
}

function patchChildren(parent, old, next, previousNodes, nodes) {
  const candidates = new Map();
  for (const child of old.childNodes) {
    const live = previousNodes.get(child);
    if (live?.parentNode !== parent) continue;
    const key = identity(child);
    if (!candidates.has(key)) candidates.set(key, []);
    candidates.get(key).push(child);
  }

  const matches = [...next.childNodes].map(child => candidates.get(identity(child))?.shift());
  for (const unused of candidates.values()) {
    for (const child of unused) previousNodes.get(child).remove();
  }

  let anchor = parent.firstChild;
  [...next.childNodes].forEach((child, index) => {
    const previous = matches[index];
    const live = previous ? previousNodes.get(previous) : mount(child, nodes);
    if (live !== anchor) {
      if (previous && parent.moveBefore && parent.isConnected) parent.moveBefore(live, anchor);
      else parent.insertBefore(live, anchor);
    }
    if (previous) patch(live, previous, child, previousNodes, nodes);
    anchor = live.nextSibling;
  });
}

export function renderMarkup(root, html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const markup = template.content;
  const nodes = new WeakMap();
  const previous = views.get(root);
  if (previous) patchChildren(root, previous.markup, markup, previous.nodes, nodes);
  else root.replaceChildren(...Array.from(markup.childNodes, node => mount(node, nodes)));
  views.set(root, {markup, nodes});
}
