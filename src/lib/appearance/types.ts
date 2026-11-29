export type Theme = "dark" | "light";

export type HexColor = `#${string}`;

export interface AppearanceConfig {
  theme: Theme;
  accents: Record<Theme, HexColor | null>;
}

export const DEFAULT_APPEARANCE: AppearanceConfig = {
  theme: "dark",
  accents: {
    dark: null,
    light: null,
  },
};
