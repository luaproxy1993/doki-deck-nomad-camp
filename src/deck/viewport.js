// Manual landscape rotation for portrait phones (same idea as the NOMAD-09 RV rotate button).
// When body.force-landscape is on, the whole page is rotated 90deg clockwise and the logical
// viewport becomes width = physical height, height = physical width.

export function isForceLandscape() {
  return document.body.classList.contains('force-landscape');
}

export function viewportSize() {
  const w = window.innerWidth || document.documentElement.clientWidth;
  const h = window.innerHeight || document.documentElement.clientHeight;
  return isForceLandscape() ? { w: h, h: w } : { w, h };
}

export function isLandscapeView() {
  const { w, h } = viewportSize();
  return w > h;
}

// Map a physical pointer position to the coordinates used for drag deltas.
export function pointerPoint(e) {
  return isForceLandscape() ? { x: e.clientY, y: -e.clientX } : { x: e.clientX, y: e.clientY };
}

// Normalized (0..1) local point inside an element, accounting for the 90deg rotation.
export function localElementPoint(el, clientX, clientY) {
  const rect = el.getBoundingClientRect();
  if (isForceLandscape()) {
    return {
      x: (clientY - rect.top) / (rect.height || 1),
      y: (rect.right - clientX) / (rect.width || 1),
    };
  }
  return {
    x: (clientX - rect.left) / (rect.width || 1),
    y: (clientY - rect.top) / (rect.height || 1),
  };
}
