import { useState } from "react";
import { Trash2 } from "lucide-react";

import { Button, IconButton, Input, Text } from "../../components/ui";

import type { Task, TaskDraft } from "./types";

import { formatDuration, getTaskDuration } from "./duration";

import styles from "./DailyPlanner.module.css";

interface TaskEditorProps {
  task?: Task;
  parent?: Task;
  busy: boolean;
  error: string | null;
  deleteHint?: string;
  onSave: (draft: TaskDraft) => Promise<void>;
  onCancel: () => void;
  onDelete?: () => Promise<void>;
}

export function TaskEditor({
  task,
  parent,
  busy,
  error,
  deleteHint,
  onSave,
  onCancel,
  onDelete,
}: TaskEditorProps) {
  const isParent = task?.kind === "parent";

  const [title, setTitle] = useState(task?.title ?? "");

  const [duration, setDuration] = useState(
    String(task?.kind === "leaf" ? task.durationMinutes : 25),
  );

  const [confirmDelete, setConfirmDelete] = useState(false);

  const minutes = Number(duration);

  const invalidTitle = title.trim().length === 0;

  const invalidDuration =
    !isParent &&
    (duration.trim() === "" ||
      !Number.isInteger(minutes) ||
      minutes <= 0 ||
      minutes > 4_294_967_295);

  const valid = !invalidTitle && !invalidDuration;

  const heading = task
    ? isParent
      ? "Edit parent task"
      : "Edit task"
    : parent
      ? "New subtask"
      : "New task";

  return (
    <form
      className={styles.editor}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        if (!valid || busy || confirmDelete) {
          return;
        }

        const draft: TaskDraft = {
          title: title.trim(),
        };

        if (!isParent) {
          draft.durationMinutes = minutes;
        }

        void onSave(draft);
      }}
    >
      <Text variant="caption" weight="medium">
        {heading}
      </Text>

      <Input
        autoFocus
        size="sm"
        placeholder={parent ? "Subtask name" : "Task name"}
        aria-label="Task name"
        required
        value={title}
        disabled={busy}
        onChange={(event) => setTitle(event.target.value)}
      />

      {isParent && task ? (
        <>
          <Input
            size="sm"
            readOnly
            aria-label="Derived parent duration"
            value={formatDuration(getTaskDuration(task))}
          />

          <Text variant="caption" tone="muted">
            Duration is calculated from subtasks.
          </Text>
        </>
      ) : (
        <Input
          size="sm"
          type="number"
          min={1}
          max={4_294_967_295}
          step={1}
          required
          suffix="min"
          aria-label="Duration in minutes"
          value={duration}
          error={invalidDuration}
          disabled={busy}
          onChange={(event) => setDuration(event.target.value)}
        />
      )}

      {invalidDuration && (
        <Text variant="caption" tone="warning">
          Enter a positive whole number of minutes.
        </Text>
      )}

      {parent?.kind === "leaf" && (
        <Text variant="caption" tone="muted">
          The existing {formatDuration(parent.durationMinutes)} estimate will be
          replaced by the subtask duration.
        </Text>
      )}

      {deleteHint && (
        <Text variant="caption" tone="muted">
          {deleteHint}
        </Text>
      )}

      {error && (
        <Text role="alert" variant="caption" tone="warning">
          {error}
        </Text>
      )}

      {confirmDelete && (
        <Text variant="caption" tone="warning">
          Delete this parent and all its subtasks?
        </Text>
      )}

      <div className={styles.editorActions}>
        {onDelete &&
          (confirmDelete ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() => void onDelete()}
            >
              Delete all
            </Button>
          ) : (
            <IconButton
              icon={Trash2}
              label="Delete task"
              size="sm"
              disabled={busy}
              onClick={() => {
                if (isParent) {
                  setConfirmDelete(true);
                } else {
                  void onDelete();
                }
              }}
            />
          ))}

        <div className={styles.spacer} />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => {
            if (confirmDelete) {
              setConfirmDelete(false);
            } else {
              onCancel();
            }
          }}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          size="sm"
          disabled={busy || !valid || confirmDelete}
        >
          {busy ? "Working..." : "Save"}
        </Button>
      </div>
    </form>
  );
}
