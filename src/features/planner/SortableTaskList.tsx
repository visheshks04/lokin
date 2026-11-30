import { useEffect, useRef, useState } from "react";

import type { PointerEvent, ReactNode } from "react";

import { createPortal, flushSync } from "react-dom";

import { motion, MotionConfig } from "motion/react";

import { Button } from "../../components/ui";

import type { MoveDestination, ParentTask, Task } from "./types";

import {
  type DragGeometry,
  type RowBounds,
  getDragDestination,
  keyboardDestination,
  originalDestination,
  projectRows,
  sameDestination,
} from "./dragLayout";

import { TaskRow } from "./TaskRow";

import styles from "./DailyPlanner.module.css";

interface SortableTaskListProps {
  tasks: Task[];
  disabled: boolean;

  onEdit: (task: Task) => void;
  onAddSubtask: (task: Task) => void;

  onMove: (id: string, destination: MoveDestination) => Promise<boolean>;

  onDraggingChange: (dragging: boolean) => void;

  renderEditor: (
    task: Task,
    slot: "edit" | "subtask",
    parent?: ParentTask,
  ) => ReactNode;
}

interface DragView {
  task: Task;
  depth: number;

  left: number;
  top: number;
  width: number;

  hiddenIds: string[];
  destination: MoveDestination | null;
}

interface PointerSession {
  pointerId: number;
  capture: HTMLUListElement;
  area: HTMLElement;

  tasks: Task[];
  view: DragView;
  geometry: DragGeometry;

  startX: number;
  startY: number;

  x: number;
  y: number;

  centerOffset: number;

  active: boolean;

  destination: MoveDestination | null;
  cleanup: () => void;
}

function translate(x: number, y: number): string {
  return `translate3d(${x}px, ${y}px, 0)`;
}

function boundsOf(element: HTMLElement, area: HTMLElement): RowBounds {
  const rect = element.getBoundingClientRect();
  const top = area.getBoundingClientRect().top;

  return {
    top: rect.top - top + area.scrollTop,
    bottom: rect.bottom - top + area.scrollTop,
  };
}

function measureGeometry(
  list: HTMLElement,
  area: HTMLElement,
  tasks: Task[],
): DragGeometry {
  const geometry: DragGeometry = {
    tasks: new Map(),
    groups: new Map(),
  };

  for (const row of list.querySelectorAll<HTMLElement>("[data-task-row]")) {
    const id = row.dataset.taskRow;

    if (id) {
      geometry.tasks.set(id, boundsOf(row, area));
    }
  }

  const footers = Array.from(
    list.querySelectorAll<HTMLElement>("[data-task-footer]"),
  );

  for (const task of tasks) {
    const root = geometry.tasks.get(task.id);

    if (!root) {
      continue;
    }

    const footer = footers.find(
      (element) => element.dataset.taskFooter === task.id,
    );

    geometry.groups.set(task.id, {
      top: root.top,
      bottom: footer ? boundsOf(footer, area).bottom : root.bottom,
    });
  }

  return geometry;
}

function isInside(session: PointerSession): boolean {
  const rect = session.area.getBoundingClientRect();

  return (
    session.x >= rect.left &&
    session.x <= rect.right &&
    session.y >= rect.top &&
    session.y <= rect.bottom
  );
}

export function SortableTaskList({
  tasks,
  disabled,
  onEdit,
  onAddSubtask,
  onMove,
  onDraggingChange,
  renderEditor,
}: SortableTaskListProps) {
  const [drag, setDrag] = useState<DragView | null>(null);

  const listRef = useRef<HTMLUListElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);

  const pointer = useRef<PointerSession | null>(null);
  const frame = useRef<number | null>(null);

  const animation = useRef<Animation | null>(null);

  const settling = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;

      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
      }

      animation.current?.cancel();

      const session = pointer.current;

      pointer.current = null;

      if (session) {
        session.cleanup();

        if (session.capture.hasPointerCapture(session.pointerId)) {
          session.capture.releasePointerCapture(session.pointerId);
        }
      }
    };
  }, []);

  const rows = projectRows(
    tasks,
    drag?.task.id ?? null,
    drag?.destination ?? null,
  );

  function stopPointer(session: PointerSession) {
    pointer.current = null;

    if (frame.current !== null) {
      cancelAnimationFrame(frame.current);
      frame.current = null;
    }

    session.cleanup();

    if (session.capture.hasPointerCapture(session.pointerId)) {
      session.capture.releasePointerCapture(session.pointerId);
    }
  }

  function resolveDestination(session: PointerSession): MoveDestination | null {
    const deltaX = session.x - session.startX;
    const deltaY = session.y - session.startY;

    const viewportTop = session.view.top + deltaY;

    const areaTop = session.area.getBoundingClientRect().top;

    const centerY =
      viewportTop + session.centerOffset - areaTop + session.area.scrollTop;

    const destination = getDragDestination(
      session.tasks,
      session.view.task,
      session.view.depth,
      deltaX,
      centerY,
      session.geometry,
    );

    const original = originalDestination(session.tasks, session.view.task.id);

    return sameDestination(destination, original) ? null : destination;
  }

  function positionGhost(session: PointerSession) {
    const ghost = ghostRef.current;

    if (!ghost) {
      return;
    }

    const x = session.view.left + session.x - session.startX;

    const y = session.view.top + session.y - session.startY;

    ghost.style.transform = translate(x, y);
  }

  function autoScroll(session: PointerSession) {
    if (!isInside(session)) {
      return;
    }

    const area = session.area;
    const rect = area.getBoundingClientRect();

    const edge = Math.min(40, rect.height / 3);

    if (edge <= 0) {
      return;
    }

    if (session.y < rect.top + edge) {
      const ratio = (rect.top + edge - session.y) / edge;

      area.scrollTop -= Math.ceil(ratio * 10);
    } else if (session.y > rect.bottom - edge) {
      const ratio = (session.y - rect.bottom + edge) / edge;

      area.scrollTop += Math.ceil(ratio * 10);
    }
  }

  function tick() {
    const session = pointer.current;

    if (!session || !session.active) {
      frame.current = null;
      return;
    }

    autoScroll(session);
    positionGhost(session);

    if (isInside(session)) {
      const destination = resolveDestination(session);

      if (!sameDestination(destination, session.destination)) {
        session.destination = destination;

        setDrag((previous) =>
          previous ? { ...previous, destination } : previous,
        );
      }
    }

    frame.current = requestAnimationFrame(tick);
  }

  async function settle(session: PointerSession, commit: boolean) {
    if (pointer.current !== session) {
      return;
    }

    stopPointer(session);

    if (!session.active) {
      return;
    }

    settling.current = true;

    const destination =
      commit && isInside(session) ? resolveDestination(session) : null;

    // Render the final placeholder before measuring it.
    flushSync(() => {
      setDrag({
        ...session.view,
        destination,
      });
    });

    const target = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>("[data-task-row]") ?? [],
    ).find((row) => row.dataset.taskRow === session.view.task.id);

    const ghost = ghostRef.current;

    try {
      if (target && ghost) {
        positionGhost(session);

        const rect = target.getBoundingClientRect();

        const depth = Number(target.dataset.depth ?? "0");

        const targetX = rect.left + depth * 17;
        const targetY = rect.top;

        const targetWidth = rect.width - depth * 17;

        const reduceMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;

        const transition = ghost.animate(
          [
            {
              transform: ghost.style.transform,
              width: ghost.style.width,
            },
            {
              transform: translate(targetX, targetY),
              width: `${targetWidth}px`,
            },
          ],
          {
            duration: reduceMotion ? 0 : 190,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
            fill: "forwards",
          },
        );

        animation.current = transition;

        await transition.finished.catch(() => undefined);
      }

      if (destination && mounted.current) {
        await onMove(session.view.task.id, destination);
      }
    } finally {
      animation.current?.cancel();
      animation.current = null;

      settling.current = false;

      if (mounted.current) {
        setDrag(null);
        onDraggingChange(false);
      }
    }
  }

  function beginPointer(
    task: Task,
    depth: number,
    event: PointerEvent<HTMLButtonElement>,
  ) {
    if (
      disabled ||
      settling.current ||
      pointer.current ||
      event.button !== 0 ||
      !event.isPrimary
    ) {
      return;
    }

    const capture = listRef.current;

    const row = event.currentTarget.closest<HTMLElement>("[data-task-row]");

    const area = capture?.closest<HTMLElement>("[data-task-scroll]");

    if (!capture || !row || !area) {
      return;
    }

    event.preventDefault();

    const rect = row.getBoundingClientRect();

    const geometry = measureGeometry(capture, area, tasks);

    const hiddenIds =
      task.kind === "parent"
        ? [task.id, ...task.children.map((child) => child.id)]
        : [task.id];

    const group = geometry.groups.get(task.id);

    const centerOffset =
      task.kind === "parent" && group
        ? (group.bottom - group.top) / 2
        : rect.height / 2;

    const view: DragView = {
      task,
      depth,

      left: rect.left + depth * 17,
      top: rect.top,
      width: rect.width - depth * 17,

      hiddenIds,
      destination: null,
    };

    function handleEscape(keyEvent: KeyboardEvent) {
      if (keyEvent.key === "Escape") {
        keyEvent.preventDefault();

        void settle(session, false);
      }
    }

    function handleBlur() {
      if (pointer.current !== session) {
        return;
      }

      stopPointer(session);
      setDrag(null);
      onDraggingChange(false);
    }

    const session: PointerSession = {
      pointerId: event.pointerId,
      capture,
      area,

      tasks,
      geometry,
      view,

      startX: event.clientX,
      startY: event.clientY,

      x: event.clientX,
      y: event.clientY,

      centerOffset,

      active: false,
      destination: null,

      cleanup: () => {
        window.removeEventListener("keydown", handleEscape);

        window.removeEventListener("blur", handleBlur);
      },
    };

    pointer.current = session;

    // Capture on the stable list, not a moving row.
    capture.setPointerCapture(event.pointerId);

    window.addEventListener("keydown", handleEscape);

    window.addEventListener("blur", handleBlur);
  }

  function handlePointerMove(event: PointerEvent<HTMLUListElement>) {
    const session = pointer.current;

    if (!session || session.pointerId !== event.pointerId) {
      return;
    }

    session.x = event.clientX;
    session.y = event.clientY;

    if (!session.active) {
      const distance = Math.hypot(
        session.x - session.startX,
        session.y - session.startY,
      );

      if (distance < 5) {
        return;
      }

      session.active = true;

      onDraggingChange(true);
      setDrag(session.view);

      frame.current = requestAnimationFrame(tick);
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLUListElement>) {
    const session = pointer.current;

    if (!session || session.pointerId !== event.pointerId) {
      return;
    }

    session.x = event.clientX;
    session.y = event.clientY;

    void settle(session, true);
  }

  function handlePointerCancel(event: PointerEvent<HTMLUListElement>) {
    const session = pointer.current;

    if (session && session.pointerId === event.pointerId) {
      void settle(session, false);
    }
  }

  const locked = disabled || drag !== null;

  return (
    <MotionConfig reducedMotion="user">
      <ul
        ref={listRef}
        className={styles.taskList}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onLostPointerCapture={handlePointerCancel}
      >
        {rows.map((row) => {
          const hidden = drag?.hiddenIds.includes(row.task.id) ?? false;

          if (row.kind === "footer") {
            return (
              <motion.li
                key={`footer-${row.task.id}`}
                layout={hidden ? false : "position"}
                transition={{
                  layout: {
                    duration: 0.2,
                    ease: [0.2, 0.8, 0.2, 1],
                  },
                }}
                className={styles.taskGroup}
                data-task-footer={row.task.id}
                style={{
                  visibility: hidden ? "hidden" : "visible",
                }}
              >
                {renderEditor(row.task, "subtask")}

                <Button
                  variant="ghost"
                  size="sm"
                  className={styles.subtaskAction}
                  disabled={locked}
                  onClick={() => onAddSubtask(row.task)}
                >
                  + Add subtask
                </Button>
              </motion.li>
            );
          }

          return (
            <motion.li
              key={`task-${row.task.id}`}
              layout={hidden ? false : "position"}
              transition={{
                layout: {
                  duration: 0.2,
                  ease: [0.2, 0.8, 0.2, 1],
                },
              }}
              className={styles.taskGroup}
              data-task-row={row.task.id}
              data-depth={row.depth}
              style={{
                visibility: hidden ? "hidden" : "visible",
              }}
            >
              <TaskRow
                task={row.task}
                depth={row.depth}
                disabled={locked}
                onEdit={onEdit}
                onPointerDown={(event) =>
                  beginPointer(row.task, row.depth, event)
                }
                onMoveKey={(event) => {
                  if (!event.altKey || locked) {
                    return;
                  }

                  const destination = keyboardDestination(
                    tasks,
                    row.task.id,
                    event.key,
                  );

                  if (destination) {
                    event.preventDefault();

                    void onMove(row.task.id, destination);
                  }
                }}
              />

              {renderEditor(row.task, "edit", row.parent)}
            </motion.li>
          );
        })}
      </ul>

      {drag &&
        createPortal(
          <div className={styles.dragOverlay} aria-hidden="true">
            <div
              ref={ghostRef}
              className={styles.dragGhost}
              style={{
                width: drag.width,
                transform: translate(drag.left, drag.top),
              }}
            >
              <TaskRow task={drag.task} ghost />

              {drag.task.kind === "parent" &&
                drag.task.children.map((child) => (
                  <TaskRow key={child.id} task={child} depth={1} ghost />
                ))}
            </div>
          </div>,
          document.body,
        )}
    </MotionConfig>
  );
}
