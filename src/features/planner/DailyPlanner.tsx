import { useState } from "react";
import { motion } from "motion/react";

import { Wordmark } from "../../components/branding/Wordmark";

import { Button, Text, Divider } from "../../components/ui";

import type { MoveDestination, ParentTask, Task, TaskDraft } from "./types";

import { formatDuration, getPlanDuration } from "./duration";

import { SortableTaskList } from "./SortableTaskList";
import { TaskEditor } from "./TaskEditor";

import styles from "./DailyPlanner.module.css";

interface DailyPlannerProps {
  date: string;
  tasks: Task[] | null;
  busy: boolean;
  error: string | null;

  onCreate: (draft: TaskDraft) => Promise<boolean>;

  onCreateSubtask: (parentId: string, draft: TaskDraft) => Promise<boolean>;

  onUpdate: (id: string, draft: TaskDraft) => Promise<boolean>;

  onDelete: (id: string) => Promise<boolean>;

  onMove: (id: string, destination: MoveDestination) => Promise<boolean>;

  onRetry: () => void;
  onClearError: () => void;
}

type EditorState =
  | { kind: "new" }
  | { kind: "edit"; id: string }
  | { kind: "subtask"; parentId: string }
  | null;

function formatDate(date: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })
    .format(new Date(date))
    .toUpperCase();
}

export function DailyPlanner({
  date,
  tasks,
  busy,
  error,
  onCreate,
  onCreateSubtask,
  onUpdate,
  onDelete,
  onMove,
  onRetry,
  onClearError,
}: DailyPlannerProps) {
  const [editor, setEditor] = useState<EditorState>(null);

  const [dragging, setDragging] = useState(false);

  const totalMinutes = getPlanDuration(tasks ?? []);

  const disabled = tasks === null || busy || editor !== null;

  function closeEditor() {
    setEditor(null);
    onClearError();
  }

  function openNewEditor() {
    onClearError();
    setEditor({ kind: "new" });
  }

  function openEditEditor(task: Task) {
    onClearError();

    setEditor({
      kind: "edit",
      id: task.id,
    });
  }

  function openSubtaskEditor(task: Task) {
    onClearError();

    setEditor({
      kind: "subtask",
      parentId: task.id,
    });
  }

  function renderEditor(
    task: Task,
    slot: "edit" | "subtask",
    parent?: ParentTask,
  ) {
    if (slot === "edit" && editor?.kind === "edit" && editor.id === task.id) {
      return (
        <TaskEditor
          key={`edit-${task.id}`}
          task={task}
          busy={busy}
          error={error}
          deleteHint={
            parent?.children.length === 1
              ? "Deleting the last subtask converts its parent into a standalone task."
              : undefined
          }
          onCancel={closeEditor}
          onSave={async (draft) => {
            if (await onUpdate(task.id, draft)) {
              closeEditor();
            }
          }}
          onDelete={async () => {
            if (await onDelete(task.id)) {
              closeEditor();
            }
          }}
        />
      );
    }

    if (
      slot === "subtask" &&
      editor?.kind === "subtask" &&
      editor.parentId === task.id
    ) {
      return (
        <TaskEditor
          key={`subtask-${task.id}`}
          parent={task}
          busy={busy}
          error={error}
          onCancel={closeEditor}
          onSave={async (draft) => {
            if (await onCreateSubtask(task.id, draft)) {
              closeEditor();
            }
          }}
        />
      );
    }

    return null;
  }

  return (
    <main className={styles.planner}>
      <header className={styles.header}>
        <Wordmark />

        <Text variant="caption" tone="muted" className={styles.metadata}>
          / {formatDate(date)}
        </Text>
      </header>

      <section className={styles.intro}>
        <Text
          as="h1"
          variant="heading"
          weight="medium"
          className={styles.heading}
        >
          Your day, in order.
        </Text>

        <Text variant="caption" tone="muted">
          {tasks === null
            ? "Loading your plan..."
            : `${tasks.length} ${
                tasks.length === 1 ? "task" : "tasks"
              } · ${formatDuration(totalMinutes)} planned`}
        </Text>
      </section>

      <section className={styles.plan} aria-label="Today's plan">
        <div className={styles.planHeader}>
          <Text
            as="h2"
            variant="caption"
            weight="medium"
            tone="muted"
            className={styles.sectionLabel}
          >
            TODAY&apos;S PLAN
          </Text>

          <Button
            variant="ghost"
            size="sm"
            className={styles.addAction}
            disabled={disabled || dragging}
            onClick={openNewEditor}
          >
            + Add
          </Button>
        </div>

        <Divider />

        <motion.div
          layoutScroll
          className={styles.scrollArea}
          data-task-scroll=""
        >
          {tasks !== null && error && editor === null && (
            <Text
              variant="caption"
              tone="warning"
              role="alert"
              className={styles.plannerError}
            >
              {error}
            </Text>
          )}

          {tasks === null ? (
            <div className={styles.emptyState}>
              {error ? (
                <>
                  <Text tone="warning" role="alert">
                    {error}
                  </Text>

                  <Button size="sm" variant="secondary" onClick={onRetry}>
                    Retry
                  </Button>
                </>
              ) : (
                <Text variant="caption" tone="muted">
                  Loading tasks...
                </Text>
              )}
            </div>
          ) : (
            <>
              {editor?.kind === "new" && (
                <TaskEditor
                  key="new"
                  busy={busy}
                  error={error}
                  onCancel={closeEditor}
                  onSave={async (draft) => {
                    if (await onCreate(draft)) {
                      closeEditor();
                    }
                  }}
                />
              )}

              {tasks.length === 0 && editor === null && (
                <div className={styles.emptyState}>
                  <Text variant="caption" tone="muted">
                    No tasks yet.
                  </Text>

                  <Button size="sm" variant="ghost" onClick={openNewEditor}>
                    + Add your first task
                  </Button>
                </div>
              )}

              <SortableTaskList
                tasks={tasks}
                disabled={disabled}
                onEdit={openEditEditor}
                onAddSubtask={openSubtaskEditor}
                onDraggingChange={setDragging}
                renderEditor={renderEditor}
                onMove={(id, destination) => {
                  onClearError();

                  return onMove(id, destination);
                }}
              />
            </>
          )}
        </motion.div>

        <Divider />
      </section>

      <Button
        className={styles.startButton}
        disabled
        title="Focus engine is not implemented yet"
      >
        <span aria-hidden="true">▶</span>
        Start first task
      </Button>
    </main>
  );
}
