import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');

type Rgb = [number, number, number];

/** Reads a `--name: H S% L%` color from globals.css, as 0 to 1. */
function token(name: string): Rgb {
  const match = css.match(
    new RegExp(`--${name}:\\s*([\\d.]+) ([\\d.]+)% ([\\d.]+)%`)
  );
  if (!match) throw new Error(`--${name} is not in globals.css`);
  const [h, s, l] = [+match[1], +match[2] / 100, +match[3] / 100];
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [channel(0), channel(8), channel(4)];
}

function luminance(color: Rgb) {
  const [r, g, b] = color.map((v) =>
    v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('text contrast', () => {
  it.each(['foreground', 'muted-foreground'])(
    '--%s is readable on ivory, sand and white',
    (text) => {
      for (const surface of ['background', 'muted', 'card']) {
        expect(contrast(token(text), token(surface))).toBeGreaterThanOrEqual(4.5);
      }
    }
  );

  // The hero only has large text, which needs less contrast.
  it.each([
    ['tinted-photo', 4.5],
    ['link-tiles', 4.5],
    ['hero', 3],
  ])(
    'ivory text is readable on a white photo under the tint of %s',
    (file, enough) => {
      const source = readFileSync(
        new URL(`../components/site/${file}.tsx`, import.meta.url),
        'utf8'
      );
      const tint = Number(source.match(/(?:bg|from)-black\/(\d+)/)?.[1]) / 100;
      const whiteUnderTint: Rgb = [1 - tint, 1 - tint, 1 - tint];
      expect(contrast(token('brand-ivory'), whiteUnderTint)).toBeGreaterThanOrEqual(enough);
    }
  );
});
