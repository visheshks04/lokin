import { useState } from "react";
import { Trash2 } from "lucide-react";

import { Button, IconButton, Input, Text } from "../../components/ui";

import type { LeafTask, TaskDraft } from "./types";

import styles from "./DailyPlanner.module.css";

interface TaskEditorProps {
  task?: LeafTask;
  busy: boolean;
  error: string | null;
  onSave: (draft: TaskDraft) => Promise<void>;
  onCancel: () => void;
  onDelete?: () => Promise<void>;
}

export function TaskEditor({
  task,
  busy,
  error,
  onSave,
  onCancel,
  onDelete,
}: TaskEditorProps) {
  const [title, setTitle] = useState(task?.title ?? "");

  const [duration, setDuration] = useState(String(task?.durationMinutes ?? 25));

  const minutes = Number(duration);

  const invalidTitle = title.trim().length === 0;

  const invalidDuration =
    duration.trim() === "" ||
    !Number.isInteger(minutes) ||
    minutes <= 0 ||
    minutes > 4_294_967_295;

  const valid = !invalidTitle && !invalidDuration;

  return (
    <form
      className={styles.editor}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        if (!valid || busy) {
          return;
        }

        void onSave({
          title: title.trim(),
          durationMinutes: minutes,
        });
      }}
    >
      <Text variant="caption" weight="medium">
        {task ? "Edit task" : "New task"}
      </Text>

      <Input
        autoFocus
        size="sm"
        placeholder="Task name"
        aria-label="Task name"
        required
        value={title}
        disabled={busy}
        onChange={(event) => setTitle(event.target.value)}
      />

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

      {invalidDuration && (
        <Text variant="caption" tone="warning">
          Enter a valid positive whole number of minutes.
        </Text>
      )}

      {error && (
        <Text role="alert" variant="caption" tone="warning">
          {error}
        </Text>
      )}

      <div className={styles.editorActions}>
        {onDelete && (
          <IconButton
            icon={Trash2}
            label="Delete task"
            size="sm"
            disabled={busy}
            onClick={() => void onDelete()}
          />
        )}

        <div className={styles.spacer} />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </Button>

        <Button type="submit" size="sm" disabled={busy || !valid}>
          {busy ? "Working..." : "Save"}
        </Button>
      </div>
    </form>
  );
}
