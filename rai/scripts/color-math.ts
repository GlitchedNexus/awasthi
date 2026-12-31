/**
 * @file Convert and compare sRGB colors for the palette generator and accessibility checks.
 * Uses Ottosson’s OKLab (2020), Machado et al. matrices (2009, severity 1.0 in linear RGB)
 * and WCAG 2 relative luminance.
 */

type Triple = [number, number, number];
type Simulation = keyof typeof MACHADO;

/** Transform three channels while preserving the tuple length that Array.map would lose. */
function mapChannels([r, g, b]: Triple, transform: (channel: number) => number): Triple {
  return [transform(r), transform(g), transform(b)];
}

/** Decode a normalized sRGB channel into linear light. */
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** Encode a linear-light channel for display in sRGB. */
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/**
 * Decode a six-digit hex color, with an optional leading #, into sRGB channels in [0, 1].
 * @throws If the color does not contain six hex digits after removing the hash.
 */
export function hexToRgb(hex: string): Triple {
  const value = hex.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(value)) throw new Error(`Not a 6-digit hex color: ${hex}`);
  return mapChannels([0, 2, 4], (index) => parseInt(value.slice(index, index + 2), 16) / 255);
}

/** Clamp normalized sRGB channels to [0, 1] and round to the nearest eight-bit hex color. */
export function rgbToHex(rgb: Triple) {
  return `#${rgb
    .map((channel) =>
      Math.round(Math.min(1, Math.max(0, channel)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/** Convert linear sRGB into OKLab lightness and opponent color coordinates. */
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

/** Convert OKLab to unclipped linear sRGB so the caller can detect out-of-gamut colors. */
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

/** Decode a six-digit hex color into linear sRGB for luminance and color-space calculations. */
const linearRgb = (hex: string) => mapChannels(hexToRgb(hex), toLinear);

/** Return OKLab lightness, chroma and hue in degrees in the range [0, 360). */
export function oklch(hex: string) {
  const [L, a, b] = linearToOklab(linearRgb(hex));
  return {
    l: L,
    c: Math.hypot(a, b),
    h: ((((Math.atan2(b, a) * 180) / Math.PI) % 360) + 360) % 360,
  };
}

/**
 * Reduce chroma as needed to fit sRGB while keeping lightness and hue fixed.
 * @param l - OKLab lightness in [0, 1].
 * @param c - Nonnegative target chroma.
 * @param h - Hue angle in degrees.
 * @returns A six-digit sRGB hex color with a leading #.
 */
export function oklchToHex(l: number, c: number, h: number) {
  const radians = (h * Math.PI) / 180;

  /** Evaluate a candidate chroma at the requested lightness and hue. */
  const linear = (chroma: number) =>
    oklabToLinear([l, chroma * Math.cos(radians), chroma * Math.sin(radians)]);

  /** Allow a small rounding tolerance at the boundaries of the linear sRGB gamut. */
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

/** Compute WCAG 2 relative luminance from 0 for black to 1 for white. */
export function relativeLuminance(hex: string) {
  const [r, g, b] = linearRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Return the WCAG 2 contrast ratio of two opaque hex colors in either order. */
export function contrast(first: string, second: string) {
  const a = relativeLuminance(first),
    b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * Composite an sRGB foreground over an opaque background and return the resulting hex color.
 * @param amount - Foreground opacity as a fraction from 0 to 1.
 */
export function mixOver(hex: string, amount: number, background: string) {
  const top = hexToRgb(hex);
  const bottom = hexToRgb(background);

  /** Blend one channel in encoded sRGB to match CSS color-mix in that space. */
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

/** Apply the selected color vision deficiency matrix and clamp the result to linear sRGB. */
function simulate(hex: string, kind: Simulation): Triple {
  const rgb = linearRgb(hex);
  const [r, g, b] = MACHADO[kind];

  /** Project the input color onto one output channel of the simulation matrix. */
  const apply = (row: Readonly<Triple>) =>
    Math.min(1, Math.max(0, row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]));
  return [apply(r), apply(g), apply(b)];
}

/**
 * Measure Euclidean distance in OKLab multiplied by 100.
 * @param kind - Optional simulation to apply to both colors before comparing them.
 */
export function deltaE(first: string, second: string, kind?: Simulation) {
  const a = linearToOklab(kind ? simulate(first, kind) : linearRgb(first));
  const b = linearToOklab(kind ? simulate(second, kind) : linearRgb(second));
  return 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/**
 * Return the smaller simulated OKLab distance across protanopia and deuteranopia, scaled by 100.
 */
export function cvdDeltaE(first: string, second: string) {
  return Math.min(deltaE(first, second, "protan"), deltaE(first, second, "deutan"));
}
