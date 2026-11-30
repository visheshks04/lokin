interface TaskBase {
  id: string;
  title: string;
}

export interface LeafTask extends TaskBase {
  kind: "leaf";
  durationMinutes: number;
}

export interface ParentTask extends TaskBase {
  kind: "parent";
  children: Task[];
}

export type Task = LeafTask | ParentTask;

export interface DailyPlan {
  date: string;
  tasks: Task[];
}

export interface TaskDraft {
  title: string;
  durationMinutes?: number;
}

export interface MoveDestination {
  parentId: string | null;
  beforeId: string | null;
}
