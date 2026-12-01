import { segmentSentenceByWord } from './wordFilters.js';

/**
 * Safe DOM element builder preventing XSS injection when inserting dynamic text.
 * @param {string} tagName
 * @param {Record<string, unknown>} [attributes]
 * @param {Array<Node | string | null | undefined>} [children]
 * @returns {HTMLElement}
 */
export function createElement(tagName, attributes = {}, children = []) {
  const element = document.createElement(tagName);
  applyAttributes(element, attributes);
  appendChildren(element, children);
  return element;
}

function applyAttributes(element, attributes) {
  for (const [key, value] of Object.entries(attributes)) {
    if (value === null || value === undefined || value === false) {
      continue;
    }
    if (key === 'className') {
      element.className = String(value);
    } else if (key === 'textContent') {
      element.textContent = String(value);
    } else if (key === 'dataset' && typeof value === 'object') {
      Object.assign(element.dataset, value);
    } else if (key === 'style' && typeof value === 'object') {
      Object.assign(element.style, value);
    } else if (key.startsWith('on') && typeof value === 'function') {
      element.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (value === true) {
      element.setAttribute(key, '');
    } else {
      element.setAttribute(key, String(value));
    }
  }
}

function appendChildren(element, children) {
  for (const child of children) {
    if (child === null || child === undefined) {
      continue;
    }
    element.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
}

/**
 * Build a safe DOM span containing an English sentence with the target word highlighted.
 * @param {string} sentence
 * @param {string} targetWord
 * @returns {HTMLSpanElement}
 */
export function buildHighlightedSentenceNode(sentence, targetWord) {
  const container = createElement('span', { className: 'example-en-text' });
  const segments = segmentSentenceByWord(sentence, targetWord);
  for (const segment of segments) {
    if (segment.isHighlight) {
      container.append(createElement('mark', { className: 'word-pill-mark', textContent: segment.text }));
    } else {
      container.append(document.createTextNode(segment.text));
    }
  }
  return container;
}

/**
 * Display a cheerful floating toast message.
 * @param {string} message
 * @param {'success' | 'info' | 'warn'} [tone]
 */
export function showToast(message, tone = 'info') {
  let tray = document.getElementById('toast-tray');
  if (!tray) {
    tray = createElement('div', { id: 'toast-tray', className: 'toast-tray', 'aria-live': 'polite' });
    document.body.append(tray);
  }
  const toast = createElement('div', {
    className: `toast-bubble toast-${tone}`,
    textContent: message,
  });
  tray.append(toast);
  window.setTimeout(() => toast.classList.add('is-leaving'), 2300);
  window.setTimeout(() => toast.remove(), 2700);
}

const CONFETTI_COLORS = ['#FF6B6B', '#FFD166', '#4ECDC4', '#7C6CF6', '#FF9F43', '#2ECC71', '#F78FB3'];

/**
 * Launch a lightweight playful confetti burst on an overlay canvas.
 * @param {number} [particleCount]
 */
export function launchConfetti(particleCount = 36) {
  if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  const canvas = createElement('canvas', { className: 'confetti-canvas' });
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }
  const particles = createConfettiParticles(canvas.width, canvas.height, particleCount);
  animateConfettiFrame(ctx, canvas, particles, 0);
}

function createConfettiParticles(width, height, count) {
  return Array.from({ length: count }, () => ({
    x: width * (0.25 + Math.random() * 0.5),
    y: height * 0.42,
    vx: (Math.random() - 0.5) * 11,
    vy: -6 - Math.random() * 8,
    size: 7 + Math.random() * 6,
    rotation: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.25,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
  }));
}

function animateConfettiFrame(ctx, canvas, particles, frame) {
  if (frame > 72) {
    canvas.remove();
    return;
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.34;
    p.rotation += p.spin;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.globalAlpha = Math.max(0, 1 - frame / 72);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
    ctx.restore();
  }
  window.requestAnimationFrame(() => animateConfettiFrame(ctx, canvas, particles, frame + 1));
}
