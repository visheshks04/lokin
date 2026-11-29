import type { AppearanceConfig, HexColor } from "./types";

export function isHexColor(value: string): value is HexColor {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

export function getLuminance(color: HexColor): number {
  if (!isHexColor(color)) {
    throw new Error(`Invalid color: ${color}`);
  }

  const rgb = [1, 3, 5].map(
    (offset) => parseInt(color.slice(offset, offset + 2), 16) / 255,
  );

  const [r, g, b] = rgb.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastColor(background: HexColor): HexColor {
  const luminance = getLuminance(background);

  const blackContrast = (luminance + 0.05) / 0.05;
  const whiteContrast = 1.05 / (luminance + 0.05);

  return blackContrast >= whiteContrast ? "#000000" : "#FFFFFF";
}

export function applyAppearance(config: AppearanceConfig): void {
  const root = document.documentElement;
  const accent = config.accents[config.theme];

  if (accent !== null && !isHexColor(accent)) {
    throw new Error(`Invalid accent: ${accent}`);
  }

  root.dataset.theme = config.theme;

  if (accent === null) {
    root.style.removeProperty("--color-accent");
    root.style.removeProperty("--color-on-accent");

    return;
  }

  root.style.setProperty("--color-accent", accent);

  root.style.setProperty("--color-on-accent", getContrastColor(accent));
}
