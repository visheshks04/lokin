import type { KeyboardEvent, PointerEvent } from "react";

import { Text } from "../../components/ui";

import type { Task } from "./types";

import { formatDuration, getTaskDuration } from "./duration";

import dragHandle from "./assets/drag-handle.svg";

import styles from "./DailyPlanner.module.css";

interface TaskRowProps {
  task: Task;
  depth?: number;
  disabled?: boolean;
  ghost?: boolean;

  onEdit?: (task: Task) => void;

  onPointerDown?: (event: PointerEvent<HTMLButtonElement>) => void;

  onMoveKey?: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

export function TaskRow({
  task,
  depth = 0,
  disabled = false,
  ghost = false,
  onEdit,
  onPointerDown,
  onMoveKey,
}: TaskRowProps) {
  const content = (
    <>
      <Text variant="task" className={styles.taskName} truncate>
        {task.title}
      </Text>

      <Text
        variant="caption"
        weight="medium"
        tone={task.kind === "parent" ? "subtle" : "default"}
        className={styles.duration}
      >
        {formatDuration(getTaskDuration(task))}
      </Text>
    </>
  );

  return (
    <div
      className={styles.taskRow}
      style={{
        paddingLeft: 2 + depth * 17,
      }}
    >
      {ghost ? (
        <span className={styles.dragHandleButton}>
          <img
            className={styles.dragHandle}
            src={dragHandle}
            alt=""
            draggable={false}
          />
        </span>
      ) : (
        <button
          type="button"
          className={styles.dragHandleButton}
          aria-label={`Move task: ${task.title}`}
          title="Drag to move, or use Alt + arrow keys"
          disabled={disabled}
          onPointerDown={onPointerDown}
          onKeyDown={onMoveKey}
        >
          <img
            className={styles.dragHandle}
            src={dragHandle}
            alt=""
            aria-hidden="true"
            draggable={false}
          />
        </button>
      )}

      <Text variant="task" tone="subtle" aria-label="Pending">
        ○
      </Text>

      {ghost ? (
        <div className={styles.taskContent}>{content}</div>
      ) : (
        <button
          type="button"
          className={styles.taskEdit}
          aria-label={`Edit task: ${task.title}`}
          disabled={disabled}
          onClick={() => onEdit?.(task)}
        >
          {content}
        </button>
      )}
    </div>
  );
}
