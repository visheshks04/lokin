import type { ReactNode } from "react";

import { Button, Text } from "../../components/ui";

import type { LeafTask, Task } from "./types";

import { formatDuration, getTaskDuration } from "./duration";

import dragHandle from "./assets/drag-handle.svg";

import styles from "./DailyPlanner.module.css";

interface TaskRowProps {
  task: Task;
  depth?: number;
  showSubtaskAction?: boolean;
  onEdit?: (task: LeafTask) => void;
  disabled?: boolean;
  editor?: ReactNode;
}

export function TaskRow({
  task,
  depth = 0,
  showSubtaskAction = false,
  onEdit,
  disabled = false,
  editor,
}: TaskRowProps) {
  const isParent = task.kind === "parent";

  const content = (
    <>
      <Text variant="task" className={styles.taskName} truncate>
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
    </>
  );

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

        {task.kind === "leaf" && onEdit ? (
          <button
            type="button"
            className={styles.taskEdit}
            aria-label={`Edit task: ${task.title}`}
            title={`Edit ${task.title}`}
            disabled={disabled}
            onClick={() => onEdit(task)}
          >
            {content}
          </button>
        ) : (
          <div className={styles.taskContent}>{content}</div>
        )}
      </div>

      {editor}

      {task.kind === "parent" && (
        <>
          <ul className={styles.taskList}>
            {task.children.map((child) => (
              <TaskRow
                key={child.id}
                task={child}
                depth={depth + 1}
                onEdit={onEdit}
                disabled={disabled}
              />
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
