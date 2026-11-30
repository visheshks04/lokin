import { DailyPlanner } from "./features/planner/DailyPlanner";
import { useTasks } from "./features/planner/useTasks";

import { useAppearance } from "./lib/appearance/useAppearance";

function getLocalDate(): string {
  const now = new Date();

  const year = now.getFullYear();

  const month = String(now.getMonth() + 1).padStart(2, "0");

  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function App() {
  useAppearance();

  const { tasks, busy, error, create, update, remove, retry, clearError } =
    useTasks();

  return (
    <DailyPlanner
      date={getLocalDate()}
      tasks={tasks}
      busy={busy}
      error={error}
      onCreate={create}
      onUpdate={update}
      onDelete={remove}
      onRetry={retry}
      onClearError={clearError}
    />
  );
}

export default App;
