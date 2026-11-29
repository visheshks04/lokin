import { Button, Text } from "../../components/ui";

import type { Task } from "./types";
import { formatDuration, getTaskDuration } from "./duration";

import dragHandle from "./assets/drag-handle.svg";
import styles from "./DailyPlanner.module.css";

interface TaskRowProps {
  task: Task;
  depth?: number;
  showSubtaskAction?: boolean;
}

export function TaskRow({
  task,
  depth = 0,
  showSubtaskAction = false,
}: TaskRowProps) {
  const isParent = task.kind === "parent";

  return (
    <li className={styles.taskGroup}>
      <div
        className={styles.taskRow}
        style={{
          paddingLeft: `${2 + depth * 17}px`,
        }}
      >
        <img
          className={styles.dragHandle}
          src={dragHandle}
          alt=""
          aria-hidden="true"
        />

        <Text variant="task" tone="subtle" aria-label="Pending">
          ○
        </Text>

        <Text
          variant="task"
          className={styles.taskName}
          truncate
          title={task.title}
        >
          {task.title}
        </Text>

        <Text
          variant="caption"
          weight="medium"
          tone={isParent ? "subtle" : "default"}
          className={styles.duration}
        >
          {formatDuration(getTaskDuration(task))}
        </Text>
      </div>

      {task.kind === "parent" && (
        <>
          <ul className={styles.taskList}>
            {task.children.map((child) => (
              <TaskRow key={child.id} task={child} depth={depth + 1} />
            ))}
          </ul>

          {showSubtaskAction && (
            <Button
              variant="ghost"
              size="sm"
              className={styles.subtaskAction}
              disabled
            >
              + Add subtask
            </Button>
          )}
        </>
      )}
    </li>
  );
}
