import { useState } from "react";

import {
  Plus,
  Settings,
  Pencil,
  Trash2,
  Play,
  Pause,
  Check,
  X,
  Clock,
  Search,
} from "lucide-react";

import { Wordmark } from "./components/branding/Wordmark";

import { Button, IconButton, Input, Text, Divider } from "./components/ui";

import { useAppearance } from "./lib/appearance/useAppearance";

const SIZES = ["sm", "md", "lg"] as const;

function App() {
  const { config, setTheme, setAccent, resetAccent, resetAppearance } =
    useAppearance();

  const [task, setTask] = useState("");
  const [duration, setDuration] = useState("25");
  const [lastAction, setLastAction] = useState("None");

  const numericDuration = Number(duration);

  const invalidDuration =
    duration.trim() === "" ||
    !Number.isInteger(numericDuration) ||
    numericDuration <= 0;

  return (
    <main
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-7)",
        padding: "var(--space-8)",
      }}
    >
      <Wordmark />

      <Text as="h1" variant="heading">
        Component playground
      </Text>

      {/* Appearance */}

      <Text as="h2" variant="heading">
        Appearance
      </Text>

      <Text tone="muted">Current theme: {config.theme}</Text>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "var(--space-3)",
          alignItems: "center",
        }}
      >
        <Button variant="secondary" onClick={() => setTheme("dark")}>
          Dark
        </Button>

        <Button variant="secondary" onClick={() => setTheme("light")}>
          Light
        </Button>

        <input
          type="color"
          aria-label="Accent color"
          value={
            config.accents[config.theme] ??
            (config.theme === "dark" ? "#c4f06c" : "#4d7c0f")
          }
          onChange={(event) => setAccent(event.target.value)}
        />

        <Button variant="ghost" onClick={resetAccent}>
          Reset accent
        </Button>

        <Button variant="ghost" onClick={resetAppearance}>
          Reset appearance
        </Button>
      </div>

      <Divider />

      {/* Buttons */}

      <Text as="h2" variant="heading">
        Buttons
      </Text>

      {SIZES.map((size) => (
        <div
          key={size}
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "var(--space-3)",
          }}
        >
          <Button size={size} onClick={() => setLastAction("Primary")}>
            Primary
          </Button>

          <Button
            size={size}
            variant="secondary"
            onClick={() => setLastAction("Secondary")}
          >
            Secondary
          </Button>

          <Button
            size={size}
            variant="ghost"
            onClick={() => setLastAction("Ghost")}
          >
            Ghost
          </Button>

          <Button size={size} disabled>
            Disabled
          </Button>
        </div>
      ))}

      <Divider />

      {/* Icon buttons */}

      <Text as="h2" variant="heading">
        Icon buttons
      </Text>

      {SIZES.map((size) => (
        <div
          key={size}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--space-3)",
          }}
        >
          <IconButton
            icon={Plus}
            label="Add task"
            variant="primary"
            size={size}
            onClick={() => setLastAction("Add task")}
          />

          <IconButton
            icon={Settings}
            label="Settings"
            variant="secondary"
            size={size}
            onClick={() => setLastAction("Settings")}
          />

          <IconButton
            icon={Pencil}
            label="Edit task"
            size={size}
            onClick={() => setLastAction("Edit task")}
          />

          <IconButton icon={Trash2} label="Delete task" size={size} disabled />
        </div>
      ))}

      <div
        style={{
          display: "flex",
          gap: "var(--space-3)",
        }}
      >
        <IconButton
          icon={Play}
          label="Play"
          onClick={() => setLastAction("Play")}
        />

        <IconButton
          icon={Pause}
          label="Pause"
          onClick={() => setLastAction("Pause")}
        />

        <IconButton
          icon={Check}
          label="Complete"
          onClick={() => setLastAction("Complete")}
        />

        <IconButton
          icon={X}
          label="Cancel"
          onClick={() => setLastAction("Cancel")}
        />
      </div>

      <Text variant="caption" tone="muted">
        Last action: {lastAction}
      </Text>

      <Divider />

      {/* Inputs */}

      <Text as="h2" variant="heading">
        Inputs
      </Text>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-4)",
          maxWidth: "var(--popover-width)",
        }}
      >
        <Input
          placeholder="Enter task name"
          aria-label="Task name"
          value={task}
          onChange={(event) => setTask(event.target.value)}
        />

        <Input
          type="number"
          min={1}
          step={1}
          prefix={<Clock size={16} aria-hidden="true" />}
          suffix="min"
          aria-label="Duration in minutes"
          aria-describedby={invalidDuration ? "duration-error" : undefined}
          value={duration}
          error={invalidDuration}
          onChange={(event) => setDuration(event.target.value)}
        />

        {invalidDuration && (
          <Text id="duration-error" variant="caption" tone="warning">
            Duration must be a positive whole number.
          </Text>
        )}

        <Input
          placeholder="Search tasks"
          aria-label="Search tasks"
          prefix={<Search size={16} aria-hidden="true" />}
        />

        <Input disabled value="Disabled input" aria-label="Disabled input" />

        <Input
          readOnly
          value="90"
          suffix="min"
          aria-label="Derived duration in minutes"
        />

        {SIZES.map((size) => (
          <Input
            key={size}
            size={size}
            placeholder={`${size} input`}
            aria-label={`${size} input`}
          />
        ))}
      </div>

      <Divider />

      {/* Typography */}

      <Text as="h2" variant="heading">
        Typography
      </Text>

      <Text as="h3" variant="heading">
        Heading
      </Text>

      <Text variant="body">Regular body text</Text>

      <Text variant="task">Regular task name</Text>

      <Text variant="task" weight="medium">
        Active task name
      </Text>

      <Text variant="caption" tone="muted">
        Caption and metadata
      </Text>

      <Text tone="subtle">Subtle text</Text>

      <Text tone="accent">Accent text</Text>

      <Text tone="warning">Warning text</Text>

      <Text tone="info">Informational text</Text>

      <Text variant="timer">25:00</Text>

      <div style={{ maxWidth: "200px" }}>
        <Text truncate>
          This is a deliberately long task description that should be truncated.
        </Text>
      </div>

      <Divider />

      {/* Configuration */}

      <Text as="h2" variant="heading">
        Appearance configuration
      </Text>

      <pre>{JSON.stringify(config, null, 2)}</pre>
    </main>
  );
}

export default App;
