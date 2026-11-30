import { useEffect, useRef, useState } from "react";

import { plannerApi } from "./api";

import type { MoveDestination, Task, TaskDraft } from "./types";

function getErrorMessage(error: unknown): string {
  if (typeof error === "string") {
    return error;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected planner error occurred";
}

export function useTasks() {
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const mutationPending = useRef(false);

  useEffect(() => {
    let active = true;

    plannerApi
      .list()
      .then((snapshot) => {
        if (active) {
          setTasks(snapshot);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(getErrorMessage(cause));
        }
      });

    return () => {
      active = false;
    };
  }, [loadAttempt]);

  async function mutate(operation: () => Promise<Task[]>): Promise<boolean> {
    if (mutationPending.current || tasks === null) {
      return false;
    }

    mutationPending.current = true;

    setBusy(true);
    setError(null);

    try {
      const snapshot = await operation();
      setTasks(snapshot);
      return true;
    } catch (cause: unknown) {
      setError(getErrorMessage(cause));
      return false;
    } finally {
      mutationPending.current = false;
      setBusy(false);
    }
  }

  function create(draft: TaskDraft) {
    return mutate(() => plannerApi.create(draft));
  }

  function createSubtask(parentId: string, draft: TaskDraft) {
    return mutate(() => plannerApi.createSubtask(parentId, draft));
  }

  function update(id: string, draft: TaskDraft) {
    return mutate(() => plannerApi.update(id, draft));
  }

  function remove(id: string) {
    return mutate(() => plannerApi.remove(id));
  }

  function move(id: string, destination: MoveDestination) {
    return mutate(() => plannerApi.move(id, destination));
  }

  function retry() {
    if (mutationPending.current) {
      return;
    }

    setError(null);
    setTasks(null);
    setLoadAttempt((previous) => previous + 1);
  }

  function clearError() {
    setError(null);
  }

  return {
    tasks,
    busy,
    error,
    create,
    createSubtask,
    update,
    remove,
    move,
    retry,
    clearError,
  };
}
