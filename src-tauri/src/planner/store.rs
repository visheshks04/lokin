use super::model::{Task, TaskDraft};

#[derive(Debug, Default)]
pub struct TaskStore {
    tasks: Vec<Task>,
    next_id: u64,
}

impl TaskStore {
    pub fn snapshot(&self) -> Vec<Task> {
        self.tasks.clone()
    }

    pub fn create(&mut self, draft: TaskDraft) -> Result<(), String> {
        let draft = draft.validate()?;

        let id = self
            .next_id
            .checked_add(1)
            .ok_or_else(|| "Task ID limit reached".to_string())?;

        let task = Task {
            id: id.to_string(),
            title: draft.title,
            duration_minutes: draft.duration_minutes,
        };

        self.tasks.push(task);
        self.next_id = id;

        Ok(())
    }

    pub fn update(&mut self, id: &str, draft: TaskDraft) -> Result<(), String> {
        let draft = draft.validate()?;

        let task = self
            .tasks
            .iter_mut()
            .find(|task| task.id == id)
            .ok_or_else(|| format!("Task not found: {id}"))?;

        task.title = draft.title;
        task.duration_minutes = draft.duration_minutes;

        Ok(())
    }

    pub fn delete(&mut self, id: &str) -> Result<(), String> {
        let index = self
            .tasks
            .iter()
            .position(|task| task.id == id)
            .ok_or_else(|| format!("Task not found: {id}"))?;

        self.tasks.remove(index);

        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn draft(title: &str, duration: u32) -> TaskDraft {
        TaskDraft {
            title: title.to_string(),
            duration_minutes: duration,
        }
    }

    #[test]
    fn creates_task_with_generated_id() {
        let mut store = TaskStore::default();

        store.create(draft("Learn Rust", 30)).unwrap();

        let tasks = store.snapshot();

        assert_eq!(tasks.len(), 1);
        assert_eq!(tasks[0].id, "1");
        assert_eq!(tasks[0].title, "Learn Rust");
        assert_eq!(tasks[0].duration_minutes, 30);
    }

    #[test]
    fn rejects_empty_title() {
        let mut store = TaskStore::default();

        assert!(store.create(draft("   ", 30)).is_err());
        assert!(store.snapshot().is_empty());
    }

    #[test]
    fn rejects_zero_duration() {
        let mut store = TaskStore::default();

        assert!(store.create(draft("Learn Rust", 0)).is_err());
        assert!(store.snapshot().is_empty());
    }

    #[test]
    fn trims_title() {
        let mut store = TaskStore::default();

        store.create(draft("  Learn Rust  ", 30)).unwrap();

        assert_eq!(store.snapshot()[0].title, "Learn Rust");
    }

    #[test]
    fn updates_existing_task() {
        let mut store = TaskStore::default();

        store.create(draft("Old title", 25)).unwrap();
        store.update("1", draft("New title", 45)).unwrap();

        let tasks = store.snapshot();

        assert_eq!(tasks[0].id, "1");
        assert_eq!(tasks[0].title, "New title");
        assert_eq!(tasks[0].duration_minutes, 45);
    }

    #[test]
    fn invalid_update_preserves_original_task() {
        let mut store = TaskStore::default();

        store.create(draft("Original", 25)).unwrap();

        let before = store.snapshot();

        assert!(store.update("1", draft("", 50)).is_err());
        assert_eq!(store.snapshot(), before);
    }

    #[test]
    fn deletes_existing_task() {
        let mut store = TaskStore::default();

        store.create(draft("First", 25)).unwrap();
        store.create(draft("Second", 45)).unwrap();

        store.delete("1").unwrap();

        let tasks = store.snapshot();

        assert_eq!(tasks.len(), 1);
        assert_eq!(tasks[0].id, "2");
    }

    #[test]
    fn rejects_unknown_task_id() {
        let mut store = TaskStore::default();

        assert!(store.delete("999").is_err());
        assert!(store.update("999", draft("Unknown", 25)).is_err());
    }

    #[test]
    fn does_not_reuse_deleted_ids() {
        let mut store = TaskStore::default();

        store.create(draft("First", 25)).unwrap();
        store.delete("1").unwrap();
        store.create(draft("Second", 30)).unwrap();

        assert_eq!(store.snapshot()[0].id, "2");
    }

    #[test]
    fn preserves_creation_order() {
        let mut store = TaskStore::default();

        store.create(draft("First", 25)).unwrap();
        store.create(draft("Second", 30)).unwrap();
        store.create(draft("Third", 45)).unwrap();

        let tasks = store.snapshot();

        assert_eq!(tasks[0].title, "First");
        assert_eq!(tasks[1].title, "Second");
        assert_eq!(tasks[2].title, "Third");
    }
}
