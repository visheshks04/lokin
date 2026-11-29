import type { DailyPlan } from "./types";

export const DEMO_PLAN: DailyPlan = {
  date: "2026-11-29",
  tasks: [
    {
      id: "1",
      title: "Build Lokin desktop",
      kind: "parent",
      children: [
        {
          id: "1.1",
          title: "Design tray interactions",
          kind: "leaf",
          durationMinutes: 25,
        },
        {
          id: "1.2",
          title: "Build Tauri popover",
          kind: "leaf",
          durationMinutes: 45,
        },
      ],
    },
    {
      id: "2",
      title: "Interview practice",
      kind: "parent",
      children: [
        {
          id: "2.1",
          title: "Review system design",
          kind: "leaf",
          durationMinutes: 45,
        },
      ],
    },
    {
      id: "3",
      title: "Read Rust chapters",
      kind: "leaf",
      durationMinutes: 20,
    },
  ],
};
