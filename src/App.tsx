import { DailyPlanner } from "./features/planner/DailyPlanner";
import { DEMO_PLAN } from "./features/planner/fixtures";
import { useAppearance } from "./lib/appearance/useAppearance";

function App() {
  useAppearance();

  return <DailyPlanner plan={DEMO_PLAN} />;
}

export default App;
