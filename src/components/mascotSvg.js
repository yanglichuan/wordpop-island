/**
 * Hand-crafted expressive SVG mascot: Mochi the Cloud-Bear (小团子熊).
 * Supports mood variations and 5 evolution accessories.
 */

const EYE_TEMPLATES = Object.freeze({
  happy: `
    <circle cx="56" cy="74" r="5.5" fill="#2D2640" class="mochi-eye"/>
    <circle cx="54" cy="72" r="2" fill="#FFFFFF"/>
    <circle cx="84" cy="74" r="5.5" fill="#2D2640" class="mochi-eye"/>
    <circle cx="82" cy="72" r="2" fill="#FFFFFF"/>
    <path d="M64 83 Q70 90 76 83" fill="none" stroke="#2D2640" stroke-width="3.2" stroke-linecap="round"/>
  `,
  cheer: `
    <path d="M50 75 Q56 67 62 75" fill="none" stroke="#2D2640" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M78 75 Q84 67 90 75" fill="none" stroke="#2D2640" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M62 82 Q70 94 78 82 Z" fill="#FF6B6B" stroke="#2D2640" stroke-width="2.5"/>
    <text x="16" y="42" font-size="16">✨</text>
    <text x="108" y="40" font-size="16">⭐</text>
  `,
  think: `
    <circle cx="56" cy="74" r="5" fill="#2D2640"/>
    <circle cx="84" cy="72" r="5.5" fill="#2D2640"/>
    <circle cx="55" cy="72" r="1.8" fill="#FFFFFF"/>
    <circle cx="83" cy="70" r="2" fill="#FFFFFF"/>
    <path d="M65 85 Q70 82 75 85" fill="none" stroke="#2D2640" stroke-width="3" stroke-linecap="round"/>
    <text x="106" y="38" font-size="16">💭</text>
  `,
  eat: `
    <path d="M50 74 Q56 69 62 74" fill="none" stroke="#2D2640" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M78 74 Q84 69 90 74" fill="none" stroke="#2D2640" stroke-width="3.4" stroke-linecap="round"/>
    <ellipse cx="70" cy="85" rx="7" ry="6" fill="#FF6B6B" stroke="#2D2640" stroke-width="2.5"/>
    <text x="102" y="42" font-size="16">💕</text>
  `,
});

const ACCESSORY_TEMPLATES = Object.freeze({
  egg: `<path d="M40 94 L50 86 L58 95 L68 85 L78 95 L88 86 L100 94 L98 118 Q70 128 42 118 Z" fill="#FFE8A3" stroke="#2D2640" stroke-width="3.2" stroke-linejoin="round"/>`,
  sprout: `
    <path d="M70 36 Q70 20 82 16 Q84 28 70 30" fill="#2ECC71" stroke="#2D2640" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M70 36 Q68 22 57 19 Q57 29 70 31" fill="#58D68D" stroke="#2D2640" stroke-width="2.8" stroke-linejoin="round"/>
  `,
  hat: `
    <ellipse cx="70" cy="37" rx="34" ry="8" fill="#FFB703" stroke="#2D2640" stroke-width="3"/>
    <path d="M48 36 Q52 14 70 14 Q88 14 92 36 Z" fill="#FFD166" stroke="#2D2640" stroke-width="3"/>
    <rect x="49" y="28" width="42" height="7" rx="3" fill="#FF6B6B" stroke="#2D2640" stroke-width="2.4"/>
  `,
  wizard: `
    <ellipse cx="70" cy="37" rx="36" ry="8" fill="#7C6CF6" stroke="#2D2640" stroke-width="3"/>
    <path d="M48 36 L72 6 L92 36 Z" fill="#6C5CE7" stroke="#2D2640" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="70" cy="24" r="4" fill="#FFD166"/>
  `,
  crown: `
    <path d="M46 37 L50 16 L62 27 L70 12 L78 27 L90 16 L94 37 Z" fill="#FFD166" stroke="#2D2640" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="70" cy="28" r="4" fill="#FF6B6B" stroke="#2D2640" stroke-width="2"/>
  `,
});

/**
 * Create an interactive animated Mochi mascot container.
 * @param {{ mood?: 'happy'|'cheer'|'think'|'eat', accessory?: string, size?: number }} [options]
 * @returns {HTMLDivElement}
 */
export function createMascotElement({ mood = 'happy', accessory = 'sprout', size = 128 } = {}) {
  const wrapper = document.createElement('div');
  wrapper.className = `mochi-mascot mood-${mood}`;
  wrapper.style.width = `${size}px`;
  wrapper.style.height = `${size}px`;
  const faceSvg = EYE_TEMPLATES[mood] || EYE_TEMPLATES.happy;
  const accessorySvg = ACCESSORY_TEMPLATES[accessory] || ACCESSORY_TEMPLATES.sprout;

  wrapper.innerHTML = `
    <svg viewBox="0 0 140 140" width="${size}" height="${size}" role="img" aria-label="小团子熊 Mochi">
      <ellipse cx="70" cy="126" rx="38" ry="8" fill="rgba(45, 38, 64, 0.12)"/>
      <circle cx="42" cy="48" r="14" fill="#FFFDF7" stroke="#2D2640" stroke-width="3.5"/>
      <circle cx="42" cy="48" r="7" fill="#FFB8C6"/>
      <circle cx="98" cy="48" r="14" fill="#FFFDF7" stroke="#2D2640" stroke-width="3.5"/>
      <circle cx="98" cy="48" r="7" fill="#FFB8C6"/>
      <path d="M32 82 C30 48, 52 36, 70 36 C88 36, 110 48, 108 82 C106 112, 92 122, 70 122 C48 122, 34 112, 32 82 Z"
            fill="#FFFDF7" stroke="#2D2640" stroke-width="3.8"/>
      <ellipse cx="45" cy="84" rx="8" ry="5" fill="#FFB8C6" opacity="0.85"/>
      <ellipse cx="95" cy="84" rx="8" ry="5" fill="#FFB8C6" opacity="0.85"/>
      <ellipse cx="70" cy="104" rx="18" ry="11" fill="#FFF4D9"/>
      <circle cx="33" cy="92" r="9" fill="#FFFDF7" stroke="#2D2640" stroke-width="3.2"/>
      <circle cx="107" cy="92" r="9" fill="#FFFDF7" stroke="#2D2640" stroke-width="3.2"/>
      ${faceSvg}
      ${accessorySvg}
    </svg>
  `;
  return wrapper;
}
