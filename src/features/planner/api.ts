import { invoke } from "@tauri-apps/api/core";

import type { MoveDestination, Task, TaskDraft } from "./types";

export const plannerApi = {
  list(): Promise<Task[]> {
    return invoke<Task[]>("list_tasks");
  },

  create(draft: TaskDraft): Promise<Task[]> {
    return invoke<Task[]>("create_task", { draft });
  },

  createSubtask(parentId: string, draft: TaskDraft): Promise<Task[]> {
    return invoke<Task[]>("create_subtask", {
      parentId,
      draft,
    });
  },

  update(id: string, draft: TaskDraft): Promise<Task[]> {
    return invoke<Task[]>("update_task", { id, draft });
  },

  remove(id: string): Promise<Task[]> {
    return invoke<Task[]>("delete_task", { id });
  },

  move(id: string, destination: MoveDestination): Promise<Task[]> {
    return invoke<Task[]>("move_task", {
      id,
      destination,
    });
  },

  totalDuration(): Promise<number> {
    return invoke<number>("get_total_duration");
  },
};
