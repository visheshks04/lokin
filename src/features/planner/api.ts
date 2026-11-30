import { invoke } from "@tauri-apps/api/core";

import type { LeafTask, StoredTask, TaskDraft } from "./types";

function toLeafTasks(tasks: StoredTask[]): LeafTask[] {
  return tasks.map((task) => ({
    ...task,
    kind: "leaf",
  }));
}

export const plannerApi = {
  async list(): Promise<LeafTask[]> {
    return toLeafTasks(await invoke<StoredTask[]>("list_tasks"));
  },

  async create(draft: TaskDraft): Promise<LeafTask[]> {
    return toLeafTasks(await invoke<StoredTask[]>("create_task", { draft }));
  },

  async update(id: string, draft: TaskDraft): Promise<LeafTask[]> {
    return toLeafTasks(
      await invoke<StoredTask[]>("update_task", { id, draft }),
    );
  },

  async remove(id: string): Promise<LeafTask[]> {
    return toLeafTasks(await invoke<StoredTask[]>("delete_task", { id }));
  },
};
