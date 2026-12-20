function rotatedRectanglePoints(cx, cy, width, height, angleDegrees) {
  var angle = angleDegrees * Math.PI / 180;
  var cos = Math.cos(angle);
  var sin = Math.sin(angle);
  var corners = [
    [-width / 2, -height / 2],
    [ width / 2, -height / 2],
    [ width / 2,  height / 2],
    [-width / 2,  height / 2]
  ];

  return corners.map(function(point) {
    return [
      cx + point[0] * cos - point[1] * sin,
      cy + point[0] * sin + point[1] * cos
    ];
  });
}

function polygonArea(points) {
  var sum = 0;
  for (var i = 0; i < points.length; i++) {
    var next = points[(i + 1) % points.length];
    sum += points[i][0] * next[1] - next[0] * points[i][1];
  }
  return Math.abs(sum) / 2;
}

function pointInsideEdge(point, edgeStart, edgeEnd) {
  return (edgeEnd[0] - edgeStart[0]) * (point[1] - edgeStart[1]) -
         (edgeEnd[1] - edgeStart[1]) * (point[0] - edgeStart[0]) >= -1e-7;
}

function lineIntersection(start, end, clipStart, clipEnd) {
  var x1 = start[0];
  var y1 = start[1];
  var x2 = end[0];
  var y2 = end[1];
  var x3 = clipStart[0];
  var y3 = clipStart[1];
  var x4 = clipEnd[0];
  var y4 = clipEnd[1];
  var denominator = (x1 - x2) * (y3 - y4) -
                    (y1 - y2) * (x3 - x4);

  if (Math.abs(denominator) < 1e-9) {
    return end;
  }

  var firstCross = x1 * y2 - y1 * x2;
  var secondCross = x3 * y4 - y3 * x4;
  return [
    (firstCross * (x3 - x4) - (x1 - x2) * secondCross) / denominator,
    (firstCross * (y3 - y4) - (y1 - y2) * secondCross) / denominator
  ];
}

function intersectConvexPolygons(subject, clip) {
  var output = subject.slice();

  for (var i = 0; i < clip.length; i++) {
    var clipStart = clip[i];
    var clipEnd = clip[(i + 1) % clip.length];
    var input = output.slice();
    output = [];

    if (!input.length) {
      break;
    }

    var previous = input[input.length - 1];
    for (var j = 0; j < input.length; j++) {
      var current = input[j];
      var currentInside = pointInsideEdge(current, clipStart, clipEnd);
      var previousInside = pointInsideEdge(previous, clipStart, clipEnd);

      if (currentInside) {
        if (!previousInside) {
          output.push(lineIntersection(previous, current, clipStart, clipEnd));
        }
        output.push(current);
      } else if (previousInside) {
        output.push(lineIntersection(previous, current, clipStart, clipEnd));
      }
      previous = current;
    }
  }

  return output;
}

function pointsAttribute(points) {
  return points.map(function(point) {
    return point[0].toFixed(2) + ',' + point[1].toFixed(2);
  }).join(' ');
}

function setupTeaserCarousel() {
  var carousel = document.querySelector('[data-teaser-carousel]');
  if (!carousel) {
    return;
  }

  var carouselSection = carousel.parentElement;
  var slides = Array.prototype.slice.call(carousel.querySelectorAll('[data-teaser-slide]'));
  var dots = Array.prototype.slice.call(carouselSection.querySelectorAll('[data-teaser-dot]'));
  var currentIndex = 0;

  function showSlide(index) {
    currentIndex = (index + slides.length) % slides.length;
    slides.forEach(function(slide, slideIndex) {
      var isActive = slideIndex === currentIndex;
      slide.classList.toggle('is-active', isActive);
      slide.setAttribute('aria-hidden', String(!isActive));
    });
    dots.forEach(function(dot, dotIndex) {
      var isActive = dotIndex === currentIndex;
      dot.classList.toggle('is-active', isActive);
      if (isActive) {
        dot.setAttribute('aria-current', 'true');
      } else {
        dot.removeAttribute('aria-current');
      }
    });
  }

  slides.forEach(function(slide) {
    var images = Array.prototype.slice.call(slide.querySelectorAll('img'));
    function markMissing() {
      slide.classList.add('is-missing');
    }
    images.forEach(function(image) {
      image.addEventListener('error', markMissing);
      if (image.complete && image.naturalWidth === 0) {
        markMissing();
      }
    });
  });

  Array.prototype.slice.call(carousel.querySelectorAll('[data-image-compare]')).forEach(function(compare) {
    var range = compare.querySelector('[data-compare-range]');
    var beforeImage = compare.querySelector('[data-compare-before]');
    var divider = compare.querySelector('[data-compare-divider]');

    function updateComparison() {
      var position = Number(range.value);
      beforeImage.style.clipPath = 'inset(0 ' + (100 - position) + '% 0 0)';
      divider.style.left = position + '%';
    }

    range.addEventListener('input', updateComparison);
    updateComparison();
  });

  dots.forEach(function(dot) {
    dot.addEventListener('click', function() {
      showSlide(Number(dot.getAttribute('data-teaser-dot')));
    });
  });
  showSlide(0);
}

function setupRBoxDemo() {
  var svg = document.getElementById('rbox-demo');
  var slider = document.getElementById('rotation-slider');
  if (!svg || !slider) {
    return;
  }

  var visualStrokeWidth = 6;
  var cases = {
    airplane: {
      label: 'airplane',
      image: './assets/img/airplane_GT_crop.jpg',
      centerX: 236,
      centerY: 217,
      referenceWidth: 272,
      referenceHeight: 232,
      referenceAngle: 66.8,
      insetLeft: 0.06,
      insetRight: 0.04,
      insetTop: 0.045,
      insetBottom: 0.025
    },
    harbor: {
      label: 'harbor',
      image: './assets/img/harbor_GT.png',
      centerX: 235.5,
      centerY: 216.5,
      referenceWidth: 85,
      referenceHeight: 228,
      referenceAngle: 8.1,
      insetLeft: 0.03,
      insetRight: 0.03,
      insetTop: 0.025,
      insetBottom: 0.025
    }
  };
  var activeCase = cases.airplane;
  var geometry = null;
  var backgroundElement = document.getElementById('rbox-background');
  var referenceElement = document.getElementById('reference-box');
  var predictionElement = document.getElementById('prediction-box');
  var intersectionElement = document.getElementById('intersection-box');
  var caseButtons = Array.prototype.slice.call(document.querySelectorAll('[data-rbox-case]'));
  var angleOutput = document.getElementById('angle-difference');
  var iouOutput = document.getElementById('rotated-iou');
  var oiouOutput = document.getElementById('orientation-iou');
  var iouThreshold = document.getElementById('iou-threshold');
  var oiouThreshold = document.getElementById('oiou-threshold');
  var dragging = false;
  var dragStartPointerAngle = 0;
  var dragStartRotation = 0;

  function buildGeometry(config) {
    var visualWidth = config.referenceWidth * (1 - config.insetLeft - config.insetRight);
    var visualHeight = config.referenceHeight * (1 - config.insetTop - config.insetBottom);
    var localXOffset = config.referenceWidth * (config.insetLeft - config.insetRight) / 2;
    var localYOffset = config.referenceHeight * (config.insetTop - config.insetBottom) / 2;
    var metricWidth = Math.max(1, visualWidth - visualStrokeWidth);
    var metricHeight = Math.max(1, visualHeight - visualStrokeWidth);
    var referenceAngleRadians = config.referenceAngle * Math.PI / 180;
    var metricReferenceCenterX = config.centerX +
      localXOffset * Math.cos(referenceAngleRadians) -
      localYOffset * Math.sin(referenceAngleRadians);
    var metricReferenceCenterY = config.centerY +
      localXOffset * Math.sin(referenceAngleRadians) +
      localYOffset * Math.cos(referenceAngleRadians);
    var referenceBox = rotatedRectanglePoints(
      metricReferenceCenterX,
      metricReferenceCenterY,
      metricWidth,
      metricHeight,
      config.referenceAngle
    );

    return {
      visualWidth: visualWidth,
      visualHeight: visualHeight,
      localXOffset: localXOffset,
      localYOffset: localYOffset,
      metricWidth: metricWidth,
      metricHeight: metricHeight,
      referenceArea: metricWidth * metricHeight,
      referenceBox: referenceBox
    };
  }

  function render(angle) {
    angle = Math.max(-90, Math.min(90, angle));
    var predictionAngle = activeCase.referenceAngle + angle;
    var predictionAngleRadians = predictionAngle * Math.PI / 180;
    var visualPredictionCenterX = activeCase.centerX +
      geometry.localXOffset * Math.cos(predictionAngleRadians) -
      geometry.localYOffset * Math.sin(predictionAngleRadians);
    var visualPredictionCenterY = activeCase.centerY +
      geometry.localXOffset * Math.sin(predictionAngleRadians) +
      geometry.localYOffset * Math.cos(predictionAngleRadians);
    var visualPrediction = rotatedRectanglePoints(
      visualPredictionCenterX,
      visualPredictionCenterY,
      geometry.visualWidth,
      geometry.visualHeight,
      predictionAngle
    );
    var metricPrediction = rotatedRectanglePoints(
      visualPredictionCenterX,
      visualPredictionCenterY,
      geometry.metricWidth,
      geometry.metricHeight,
      predictionAngle
    );
    var intersection = intersectConvexPolygons(metricPrediction, geometry.referenceBox);
    var intersectionArea = intersection.length >= 3 ? polygonArea(intersection) : 0;
    var unionArea = 2 * geometry.referenceArea - intersectionArea;
    var iou = intersectionArea / unionArea;
    var angleDifference = Math.abs(angle);
    var orientationWeight = 1 - Math.sqrt(angleDifference / 90);
    var oiou = orientationWeight * iou;

    predictionElement.setAttribute('points', pointsAttribute(visualPrediction));
    referenceElement.setAttribute('points', pointsAttribute(geometry.referenceBox));
    intersectionElement.setAttribute('points', pointsAttribute(intersection));
    slider.value = Math.round(angle);
    angleOutput.value = angleDifference.toFixed(0) + '°';
    iouOutput.value = iou.toFixed(3);
    oiouOutput.value = oiou.toFixed(3);
    updateThresholdBadge(iouThreshold, iou);
    updateThresholdBadge(oiouThreshold, oiou);
  }

  function updateThresholdBadge(element, value) {
    var passes = value >= 0.5 - 1e-9;
    element.textContent = passes ? 'Pass (≥ 0.5)' : 'Fail (< 0.5)';
    element.classList.toggle('is-pass', passes);
    element.classList.toggle('is-fail', !passes);
  }

  function pointerAngle(event) {
    var point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    var svgPoint = point.matrixTransform(svg.getScreenCTM().inverse());
    return Math.atan2(
      svgPoint.y - activeCase.centerY,
      svgPoint.x - activeCase.centerX
    ) * 180 / Math.PI;
  }

  function selectCase(caseId) {
    if (!cases[caseId]) {
      return;
    }
    activeCase = cases[caseId];
    geometry = buildGeometry(activeCase);
    dragging = false;
    backgroundElement.setAttribute('href', activeCase.image);
    svg.setAttribute('aria-label', 'Interactive rotated-box comparison for ' + activeCase.label);
    caseButtons.forEach(function(button) {
      var isActive = button.getAttribute('data-rbox-case') === caseId;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
    render(Number(slider.defaultValue));
  }

  slider.addEventListener('input', function() {
    render(Number(slider.value));
  });

  predictionElement.addEventListener('pointerdown', function(event) {
    dragging = true;
    dragStartPointerAngle = pointerAngle(event);
    dragStartRotation = Number(slider.value);
    predictionElement.setPointerCapture(event.pointerId);
  });

  predictionElement.addEventListener('pointermove', function(event) {
    if (dragging) {
      var angleDelta = pointerAngle(event) - dragStartPointerAngle;
      while (angleDelta < -180) angleDelta += 360;
      while (angleDelta > 180) angleDelta -= 360;
      render(dragStartRotation + angleDelta);
    }
  });

  predictionElement.addEventListener('pointerup', function(event) {
    dragging = false;
    predictionElement.releasePointerCapture(event.pointerId);
  });

  predictionElement.addEventListener('pointercancel', function() {
    dragging = false;
  });

  predictionElement.addEventListener('keydown', function(event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      render(Number(slider.value) - 1);
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      render(Number(slider.value) + 1);
    }
  });

  caseButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      selectCase(button.getAttribute('data-rbox-case'));
    });
  });

  selectCase('airplane');
}


document.addEventListener('DOMContentLoaded', function() {
  setupTeaserCarousel();
  setupRBoxDemo();
  setupFigureViewer();
  setupCitationCopy();
});

function setupFigureViewer() {
  var dialog = document.querySelector('.figure-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  var image = dialog.querySelector('img');
  var title = dialog.querySelector('h2');
  var sizeButton = dialog.querySelector('[data-figure-size]');
  var view = dialog.querySelector('.figure-dialog-view');
  var trigger;

  document.querySelectorAll('[data-figure-zoom]').forEach(function(link) {
    link.addEventListener('click', function(event) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      image.src = link.href;
      image.alt = link.querySelector('img').alt;
      title.textContent = image.alt;
      dialog.classList.remove('is-zoomed');
      sizeButton.textContent = 'Original size';
      sizeButton.setAttribute('aria-pressed', 'false');
      dialog.showModal();
      view.scrollTop = view.scrollLeft = 0;
      document.body.classList.add('figure-viewer-open');
    });
  });
  sizeButton.addEventListener('click', function() {
    var zoomed = dialog.classList.toggle('is-zoomed');
    sizeButton.textContent = zoomed ? 'Fit to screen' : 'Original size';
    sizeButton.setAttribute('aria-pressed', String(zoomed));
  });
  dialog.querySelector('[data-figure-close]').addEventListener('click', function() {
    dialog.close();
  });
  dialog.addEventListener('click', function(event) {
    var bounds = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
  });
  dialog.addEventListener('close', function() {
    document.body.classList.remove('figure-viewer-open');
    if (trigger) trigger.focus({preventScroll: true});
  });
}

function setupCitationCopy() {
  var button = document.querySelector('[data-copy-bibtex]');
  var code = document.querySelector('#BibTeX code');
  var status = document.querySelector('[data-copy-status]');
  if (!button || !code || !status) return;
  button.hidden = false;
  button.addEventListener('click', async function() {
    try {
      await navigator.clipboard.writeText(code.textContent.trim());
      status.textContent = 'BibTeX copied.';
    } catch (error) {
      var range = document.createRange();
      range.selectNodeContents(code);
      var selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Automatic copy is unavailable. The citation is selected; use Ctrl+C or ⌘C to copy.';
    }
  });
}
