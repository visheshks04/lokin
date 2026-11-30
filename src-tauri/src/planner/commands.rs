use std::sync::MutexGuard;

use tauri::State;

use super::{
    PlannerState, TaskStore,
    model::{Task, TaskDraft},
};

fn lock_store(state: &PlannerState) -> Result<MutexGuard<'_, TaskStore>, String> {
    state
        .lock()
        .map_err(|_| "Planner state lock poisoned".to_string())
}

#[tauri::command]
pub fn list_tasks(state: State<'_, PlannerState>) -> Result<Vec<Task>, String> {
    let store = lock_store(state.inner())?;
    Ok(store.snapshot())
}

#[tauri::command]
pub fn create_task(state: State<'_, PlannerState>, draft: TaskDraft) -> Result<Vec<Task>, String> {
    let mut store = lock_store(state.inner())?;

    store.create(draft)?;

    Ok(store.snapshot())
}

#[tauri::command]
pub fn create_subtask(
    state: State<'_, PlannerState>,
    parent_id: String,
    draft: TaskDraft,
) -> Result<Vec<Task>, String> {
    let mut store = lock_store(state.inner())?;

    store.create_subtask(&parent_id, draft)?;

    Ok(store.snapshot())
}

#[tauri::command]
pub fn update_task(
    state: State<'_, PlannerState>,
    id: String,
    draft: TaskDraft,
) -> Result<Vec<Task>, String> {
    let mut store = lock_store(state.inner())?;

    store.update(&id, draft)?;

    Ok(store.snapshot())
}

#[tauri::command]
pub fn delete_task(state: State<'_, PlannerState>, id: String) -> Result<Vec<Task>, String> {
    let mut store = lock_store(state.inner())?;

    store.delete(&id)?;

    Ok(store.snapshot())
}

#[tauri::command]
pub fn get_total_duration(state: State<'_, PlannerState>) -> Result<u64, String> {
    let store = lock_store(state.inner())?;

    Ok(store.total_duration())
}

#[tauri::command]
pub fn move_task(
    state: State<'_, PlannerState>,
    id: String,
    destination: super::model::MoveDestination,
) -> Result<Vec<Task>, String> {
    let mut store = lock_store(state.inner())?;

    store.move_task(&id, destination)?;

    Ok(store.snapshot())
}
