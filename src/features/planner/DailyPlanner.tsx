import { useState } from "react";

import { Wordmark } from "../../components/branding/Wordmark";

import { Button, Text, Divider } from "../../components/ui";

import type { LeafTask, TaskDraft } from "./types";

import { formatDuration, getPlanDuration } from "./duration";

import { TaskRow } from "./TaskRow";
import { TaskEditor } from "./TaskEditor";

import styles from "./DailyPlanner.module.css";

interface DailyPlannerProps {
  date: string;
  tasks: LeafTask[] | null;
  busy: boolean;
  error: string | null;
  onCreate: (draft: TaskDraft) => Promise<boolean>;
  onUpdate: (id: string, draft: TaskDraft) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  onRetry: () => void;
  onClearError: () => void;
}

type EditorState = { kind: "new" } | { kind: "edit"; id: string } | null;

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
  onUpdate,
  onDelete,
  onRetry,
  onClearError,
}: DailyPlannerProps) {
  const [editor, setEditor] = useState<EditorState>(null);

  const totalMinutes = getPlanDuration(tasks ?? []);

  function closeEditor() {
    setEditor(null);
    onClearError();
  }

  function openNewEditor() {
    onClearError();
    setEditor({ kind: "new" });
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
            disabled={tasks === null || busy || editor !== null}
            onClick={openNewEditor}
          >
            + Add
          </Button>
        </div>

        <Divider />

        <div className={styles.scrollArea}>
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

              <ul className={styles.taskList}>
                {tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    disabled={busy || editor !== null}
                    onEdit={(selected) => {
                      onClearError();

                      setEditor({
                        kind: "edit",
                        id: selected.id,
                      });
                    }}
                    editor={
                      editor?.kind === "edit" && editor.id === task.id ? (
                        <TaskEditor
                          key={task.id}
                          task={task}
                          busy={busy}
                          error={error}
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
                      ) : undefined
                    }
                  />
                ))}
              </ul>
            </>
          )}
        </div>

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
