import { useEffect, useState } from "react";

import { applyAppearance, isHexColor } from "./appearance";

import { DEFAULT_APPEARANCE, type AppearanceConfig, type Theme } from "./types";

export function useAppearance() {
  const [config, setConfig] = useState<AppearanceConfig>(DEFAULT_APPEARANCE);

  useEffect(() => {
    applyAppearance(config);
  }, [config]);

  function setTheme(theme: Theme) {
    setConfig((previous) => ({
      ...previous,
      theme,
    }));
  }

  function setAccent(accent: string) {
    if (!isHexColor(accent)) {
      throw new Error(`Invalid accent: ${accent}`);
    }

    setConfig((previous) => ({
      ...previous,
      accents: {
        ...previous.accents,
        [previous.theme]: accent,
      },
    }));
  }

  function resetAccent() {
    setConfig((previous) => ({
      ...previous,
      accents: {
        ...previous.accents,
        [previous.theme]: null,
      },
    }));
  }

  function resetAppearance() {
    setConfig(DEFAULT_APPEARANCE);
  }

  return {
    config,
    setTheme,
    setAccent,
    resetAccent,
    resetAppearance,
  };
}
