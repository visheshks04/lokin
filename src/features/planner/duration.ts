import type { Task } from "./types";

export function getTaskDuration(task: Task): number {
  if (task.kind === "leaf") {
    return task.durationMinutes;
  }

  return task.children.reduce(
    (total, child) => total + getTaskDuration(child),
    0,
  );
}

export function getPlanDuration(tasks: Task[]): number {
  return tasks.reduce((total, task) => total + getTaskDuration(task), 0);
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) {
    return `${remainingMinutes}m`;
  }

  if (remainingMinutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${remainingMinutes}m`;
}
