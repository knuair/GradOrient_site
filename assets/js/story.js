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
  const toggle = find('.story-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const end = 5400;
  let elapsed = 0, start = 0, frame = 0;

  const vessels = Array.from(story.querySelectorAll('.vessel'), node => ({
    angle: Number(node.dataset.angle),
    edges: node.querySelector('.edges'),
    boundary: node.querySelector('.boundary'),
    dial: node.querySelector('.dial'),
    bearing: node.querySelector('.bearing')
  }));
  const scene = find('#sea'), letters = find('.grad-letters');
  const compass = find('.compass'), needle = find('.needle');

  function draw(progress) {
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
    transform(compass, 'translate(500 139) scale(' + (2.12 - 1.12 * settle) + ')');
    const swing = Math.sin(Math.PI * progress(3680, 1720));
    transform(needle, 'rotate(' + (-43 + 17 * swing) + ')');
    const reveal = progress(4040, 1170);
    opacity(letters, reveal);
    transform(letters, 'translate(0 ' + 16 * (1 - reveal) + ')');
  }

  function render(t) {
    elapsed = Math.min(end, Math.max(0, t));
    const progress = (at, duration) => ease(clamp((elapsed - at) / duration));
    draw(progress);
  }

  function updateButton(running) {
    const done = elapsed >= end;
    const label = running ? 'Pause animation' : done ? 'Replay animation' : 'Resume animation';
    attr(toggle, 'aria-label', label);
    toggle.title = label;
    attr(toggle.querySelector('path'), 'd', running ? 'M8 5v14M16 5v14' :
      done ? 'M3 4v6h6M3.5 10a9 9 0 1 1 2.1 8' : 'M6 4L19 12L6 20Z');
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    updateButton(false);
  }

  function tick(time) {
    render(time - start);
    if (elapsed >= end) pause();
    else frame = requestAnimationFrame(tick);
  }

  function play() {
    if (elapsed >= end) elapsed = 0;
    render(elapsed);
    start = performance.now() - elapsed;
    updateButton(true);
    frame = requestAnimationFrame(tick);
  }

  toggle.addEventListener('click', () => frame ? pause() : play());
  reduced.addEventListener('change', () => { render(end); pause(); });
  toggle.hidden = false;
  if (reduced.matches) { render(end); pause(); }
  else play();
})();
