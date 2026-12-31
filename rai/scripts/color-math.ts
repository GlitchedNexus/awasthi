// Color math for Rai's palette scripts: OKLab/OKLCH, sRGB gamut mapping, WCAG contrast, and
// color-vision-deficiency simulation. Formulas: OKLab (Björn Ottosson, 2020); CVD matrices
// (Machado, Oliveira & Fernandes, 2009, severity 1.0, linear RGB); WCAG 2 relative luminance.

type Triple = [number, number, number];
type Simulation = keyof typeof MACHADO;

// Array.map loses the fixed length needed by the color transforms.
function mapChannels([r, g, b]: Triple, transform: (channel: number) => number): Triple {
  return [transform(r), transform(g), transform(b)];
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function hexToRgb(hex: string): Triple {
  const value = hex.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(value)) throw new Error(`Not a 6-digit hex color: ${hex}`);
  return mapChannels([0, 2, 4], (index) => parseInt(value.slice(index, index + 2), 16) / 255);
}

export function rgbToHex(rgb: Triple) {
  return `#${rgb
    .map((channel) =>
      Math.round(Math.min(1, Math.max(0, channel)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function linearToOklab([r, g, b]: Triple): Triple {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToLinear([L, a, b]: Triple): Triple {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const linearRgb = (hex: string) => mapChannels(hexToRgb(hex), toLinear);

export function oklch(hex: string) {
  const [L, a, b] = linearToOklab(linearRgb(hex));
  return {
    l: L,
    c: Math.hypot(a, b),
    h: ((((Math.atan2(b, a) * 180) / Math.PI) % 360) + 360) % 360,
  };
}

/** The sRGB hex for an OKLCH color, reducing chroma until it fits the sRGB gamut. */
export function oklchToHex(l: number, c: number, h: number) {
  const radians = (h * Math.PI) / 180;
  const linear = (chroma: number) =>
    oklabToLinear([l, chroma * Math.cos(radians), chroma * Math.sin(radians)]);
  const inGamut = (rgb: Triple) => rgb.every((channel) => channel >= -1e-6 && channel <= 1 + 1e-6);
  let low = 0;
  let high = c;
  if (!inGamut(linear(high))) {
    for (let step = 0; step < 32; step += 1) {
      const middle = (low + high) / 2;
      if (inGamut(linear(middle))) low = middle;
      else high = middle;
    }
    high = low;
  }
  return rgbToHex(mapChannels(linear(high), toGamma));
}

export function relativeLuminance(hex: string) {
  const [r, g, b] = linearRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio between two opaque colors. */
export function contrast(first: string, second: string) {
  const a = relativeLuminance(first),
    b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** `color-mix(in srgb, color amount, transparent)` composited over an opaque background. */
export function mixOver(hex: string, amount: number, background: string) {
  const top = hexToRgb(hex);
  const bottom = hexToRgb(background);
  const blend = (index: 0 | 1 | 2) => top[index] * amount + bottom[index] * (1 - amount);
  return rgbToHex([blend(0), blend(1), blend(2)]);
}

const MACHADO = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
} as const;

function simulate(hex: string, kind: Simulation): Triple {
  const rgb = linearRgb(hex);
  const [r, g, b] = MACHADO[kind];
  const apply = (row: Readonly<Triple>) =>
    Math.min(1, Math.max(0, row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]));
  return [apply(r), apply(g), apply(b)];
}

/** Euclidean distance in OKLab ×100, optionally under simulated protanopia or deuteranopia. */
export function deltaE(first: string, second: string, kind?: Simulation) {
  const a = linearToOklab(kind ? simulate(first, kind) : linearRgb(first));
  const b = linearToOklab(kind ? simulate(second, kind) : linearRgb(second));
  return 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** The smaller protanopia and deuteranopia difference between two colors. */
export function cvdDeltaE(first: string, second: string) {
  return Math.min(deltaE(first, second, "protan"), deltaE(first, second, "deutan"));
}
