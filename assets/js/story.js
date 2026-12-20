(() => {
  'use strict';
  const story = document.querySelector('.story');
  if (!story) return;
  const find = selector => story.querySelector(selector);
  const attr = (node, name, value) => node.setAttribute(name, value);
  const opacity = (node, value) => attr(node, 'opacity', value);
  const transform = (node, value) => attr(node, 'transform', value);
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = n => n * n * (3 - 2 * n);

  const vessels = Array.from(story.querySelectorAll('.vessel'), node => ({
    angle: Number(node.dataset.angle),
    edges: node.querySelector('.edges'),
    boundary: node.querySelector('.boundary'),
    dial: node.querySelector('.dial'),
    bearing: node.querySelector('.bearing')
  }));
  const scene = find('#sea'), letters = find('.grad-letters');
  const compass = find('.compass'), needle = find('.needle');

  function render(fraction) {
    const elapsed = fraction * 5400;
    const progress = (at, length) => ease(clamp((elapsed - at) / length));
    const dissolve = progress(3350, 880);
    opacity(scene, 1 - dissolve);
    vessels.forEach((ship, i) => {
      const offset = 145 * i;
      const edges = progress(490 + offset, 1040);
      const align = progress(1390 + offset, 1310);
      opacity(ship.boundary, (.35 + .65 * progress(offset, 460)) * (1 - .78 * edges) * (1 - align));
      opacity(ship.edges, edges * (1 - align));
      opacity(ship.dial, progress(760 + offset, 1210));
      opacity(ship.bearing, progress(1320 + offset, 550));
      transform(ship.bearing, 'rotate(' + ship.angle * align + ')');
      // The dial continues turning as its box settles on the edge direction.
      transform(ship.dial, 'rotate(' + ship.angle * progress(640 + offset, 2810) + ')');
    });

    // Match the middle ship's dial and heading to the compass in the wordmark.
    const settle = progress(3620, 1520);
    opacity(compass, progress(3330, 840));
    transform(compass, 'translate(500 ' + (130 + 9 * settle) + ') scale(' + (1 + .36 * (1 - settle)) + ')');
    const swing = Math.sin(Math.PI * progress(3680, 1720));
    transform(needle, 'rotate(' + (-43 + 17 * swing) + ')');
    const reveal = progress(4040, 1170);
    opacity(letters, reveal);
    transform(letters, 'translate(0 ' + 16 * (1 - reveal) + ')');
  }

  // Run once, then keep the wordmark still.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 4600;
  const start = performance.now();
  let frame;

  function tick(now) {
    const elapsed = Math.max(0, now - start);
    render(Math.min(1, elapsed / duration));
    if (elapsed < duration) frame = requestAnimationFrame(tick);
    else reduced.removeEventListener('change', finish);
  }

  function finish() {
    cancelAnimationFrame(frame);
    reduced.removeEventListener('change', finish);
    render(1);
  }

  if (reduced.matches) {
    render(1);
  } else {
    reduced.addEventListener('change', finish);
    tick(start);
  }
})();
