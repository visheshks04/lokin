import type { MoveDestination, ParentTask, Task } from "./types";

interface Group {
  root: Task;
  children: Task[];
}

export type LayoutRow =
  | {
      kind: "task";
      task: Task;
      depth: number;
      parent?: ParentTask;
    }
  | {
      kind: "footer";
      task: Task;
    };

export interface RowBounds {
  top: number;
  bottom: number;
}

export interface DragGeometry {
  tasks: Map<string, RowBounds>;
  groups: Map<string, RowBounds>;
}

function groupsFrom(tasks: Task[]): Group[] {
  return tasks.map((task) => ({
    root: task,
    children: task.kind === "parent" ? [...task.children] : [],
  }));
}

function flatten(groups: Group[]): LayoutRow[] {
  const rows: LayoutRow[] = [];

  for (const group of groups) {
    rows.push({
      kind: "task",
      task: group.root,
      depth: 0,
    });

    for (const child of group.children) {
      rows.push({
        kind: "task",
        task: child,
        depth: 1,
        parent: group.root.kind === "parent" ? group.root : undefined,
      });
    }

    rows.push({
      kind: "footer",
      task: group.root,
    });
  }

  return rows;
}

export function projectRows(
  tasks: Task[],
  movingId: string | null,
  destination: MoveDestination | null,
): LayoutRow[] {
  const groups = groupsFrom(tasks);

  if (!movingId || !destination) {
    return flatten(groups);
  }

  let moving: Group | undefined;

  const rootIndex = groups.findIndex((group) => group.root.id === movingId);

  if (rootIndex !== -1) {
    moving = groups.splice(rootIndex, 1)[0];
  } else {
    for (const group of groups) {
      const childIndex = group.children.findIndex(
        (child) => child.id === movingId,
      );

      if (childIndex !== -1) {
        moving = {
          root: group.children.splice(childIndex, 1)[0],
          children: [],
        };

        break;
      }
    }
  }

  if (!moving) {
    return flatten(groupsFrom(tasks));
  }

  if (destination.parentId === null) {
    const index =
      destination.beforeId === null
        ? groups.length
        : groups.findIndex((group) => group.root.id === destination.beforeId);

    if (index < 0) {
      return flatten(groupsFrom(tasks));
    }

    groups.splice(index, 0, moving);
  } else {
    const parent = groups.find(
      (group) => group.root.id === destination.parentId,
    );

    if (!parent || moving.root.kind !== "leaf") {
      return flatten(groupsFrom(tasks));
    }

    const index =
      destination.beforeId === null
        ? parent.children.length
        : parent.children.findIndex(
            (child) => child.id === destination.beforeId,
          );

    if (index < 0) {
      return flatten(groupsFrom(tasks));
    }

    parent.children.splice(index, 0, moving.root);
  }

  return flatten(groups);
}

export function originalDestination(
  tasks: Task[],
  id: string,
): MoveDestination | null {
  const index = tasks.findIndex((task) => task.id === id);

  if (index !== -1) {
    return {
      parentId: null,
      beforeId: tasks[index + 1]?.id ?? null,
    };
  }

  for (const task of tasks) {
    if (task.kind !== "parent") {
      continue;
    }

    const index = task.children.findIndex((child) => child.id === id);

    if (index !== -1) {
      return {
        parentId: task.id,
        beforeId: task.children[index + 1]?.id ?? null,
      };
    }
  }

  return null;
}

export function sameDestination(
  a: MoveDestination | null,
  b: MoveDestination | null,
): boolean {
  if (a === null || b === null) {
    return a === b;
  }

  return a.parentId === b.parentId && a.beforeId === b.beforeId;
}

function midpoint(bounds: RowBounds): number {
  return (bounds.top + bounds.bottom) / 2;
}

export function getDragDestination(
  tasks: Task[],
  moving: Task,
  initialDepth: number,
  horizontalDelta: number,
  centerY: number,
  geometry: DragGeometry,
): MoveDestination | null {
  const indentationThreshold = 22;

  const nested =
    moving.kind === "leaf" &&
    (initialDepth === 0
      ? horizontalDelta >= indentationThreshold
      : horizontalDelta > -indentationThreshold);

  const roots = tasks.filter((task) => task.id !== moving.id);

  if (!nested) {
    const before = roots.find((task) => {
      const bounds = geometry.groups.get(task.id);

      return bounds && centerY < midpoint(bounds);
    });

    return {
      parentId: null,
      beforeId: before?.id ?? null,
    };
  }

  // The vertical position selects the parent.
  let parent = roots[0];

  for (const root of roots) {
    const bounds = geometry.groups.get(root.id);

    if (bounds && centerY >= bounds.top) {
      parent = root;
    }
  }

  if (!parent) {
    return null;
  }

  const children =
    parent.kind === "parent"
      ? parent.children.filter((child) => child.id !== moving.id)
      : [];

  const before = children.find((child) => {
    const bounds = geometry.tasks.get(child.id);

    return bounds && centerY < midpoint(bounds);
  });

  return {
    parentId: parent.id,
    beforeId: before?.id ?? null,
  };
}

export function keyboardDestination(
  tasks: Task[],
  id: string,
  key: string,
): MoveDestination | null {
  const source = originalDestination(tasks, id);

  if (!source) {
    return null;
  }

  const parent = tasks.find((task) => task.id === source.parentId);

  const siblings = parent?.kind === "parent" ? parent.children : tasks;

  const index = siblings.findIndex((task) => task.id === id);

  const task = siblings[index];

  if (!task) {
    return null;
  }

  if (key === "ArrowUp" && index > 0) {
    return {
      parentId: source.parentId,
      beforeId: siblings[index - 1].id,
    };
  }

  if (key === "ArrowDown" && index < siblings.length - 1) {
    return {
      parentId: source.parentId,
      beforeId: siblings[index + 2]?.id ?? null,
    };
  }

  if (
    key === "ArrowRight" &&
    source.parentId === null &&
    task.kind === "leaf" &&
    index > 0
  ) {
    return {
      parentId: tasks[index - 1].id,
      beforeId: null,
    };
  }

  if (key === "ArrowLeft" && parent) {
    const parentIndex = tasks.findIndex((task) => task.id === parent.id);

    return {
      parentId: null,
      beforeId: tasks[parentIndex + 1]?.id ?? null,
    };
  }

  return null;
}
