import { Wordmark } from "../../components/branding/Wordmark";

import { Button, Text, Divider } from "../../components/ui";

import type { DailyPlan } from "./types";

import { formatDuration, getPlanDuration } from "./duration";

import { TaskRow } from "./TaskRow";

import styles from "./DailyPlanner.module.css";

interface DailyPlannerProps {
  plan: DailyPlan;
}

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

export function DailyPlanner({ plan }: DailyPlannerProps) {
  const totalMinutes = getPlanDuration(plan.tasks);

  return (
    <main className={styles.planner}>
      <header className={styles.header}>
        <Wordmark />

        <Text variant="caption" tone="muted" className={styles.metadata}>
          / {formatDate(plan.date)}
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
          {plan.tasks.length} {plan.tasks.length === 1 ? "task" : "tasks"}
          {"  ·  "}
          {formatDuration(totalMinutes)} planned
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
            disabled
          >
            + Add
          </Button>
        </div>

        <Divider />

        <ul className={styles.taskList}>
          {plan.tasks.map((task, index) => (
            <TaskRow
              key={task.id}
              task={task}
              showSubtaskAction={index === 0}
            />
          ))}
        </ul>

        <Divider />
      </section>

      <Button className={styles.startButton} disabled>
        <span aria-hidden="true">▶</span>
        Start first task
      </Button>
    </main>
  );
}
