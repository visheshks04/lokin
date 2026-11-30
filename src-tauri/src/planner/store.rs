use super::model::{Task, TaskDraft, TaskKind};

#[derive(Debug, Default)]
pub struct TaskStore {
    tasks: Vec<Task>,
    next_id: u64,
}

impl TaskStore {
    pub fn snapshot(&self) -> Vec<Task> {
        self.tasks.clone()
    }

    pub fn total_duration(&self) -> u64 {
        self.tasks.iter().map(Task::duration_minutes).sum()
    }

    fn next_task_id(&self) -> Result<u64, String> {
        self.next_id
            .checked_add(1)
            .ok_or_else(|| "Task ID limit reached".into())
    }

    fn find_mut(&mut self, id: &str) -> Option<&mut Task> {
        for task in &mut self.tasks {
            if task.id == id {
                return Some(task);
            }

            if let TaskKind::Parent { children } = &mut task.kind
                && let Some(child) = children.iter_mut().find(|child| child.id == id)
            {
                return Some(child);
            }
        }

        None
    }

    pub fn create(&mut self, draft: TaskDraft) -> Result<(), String> {
        let draft = draft.validate()?;
        let duration = draft.leaf_duration()?;
        let id = self.next_task_id()?;

        self.tasks
            .push(Task::leaf(id.to_string(), draft.title, duration));

        self.next_id = id;

        Ok(())
    }

    pub fn create_subtask(&mut self, parent_id: &str, draft: TaskDraft) -> Result<(), String> {
        let draft = draft.validate()?;
        let duration = draft.leaf_duration()?;

        // Only root tasks can become parents.
        let index = self
            .tasks
            .iter()
            .position(|task| task.id == parent_id)
            .ok_or_else(|| "Subtasks can only be added to root tasks".to_string())?;

        let id = self.next_task_id()?;

        let child = Task::leaf(id.to_string(), draft.title, duration);

        let parent = &mut self.tasks[index];

        match &mut parent.kind {
            TaskKind::Leaf { .. } => {
                parent.kind = TaskKind::Parent {
                    children: vec![child],
                };
            }

            TaskKind::Parent { children } => {
                children.push(child);
            }
        }

        self.next_id = id;

        Ok(())
    }

    pub fn update(&mut self, id: &str, draft: TaskDraft) -> Result<(), String> {
        let draft = draft.validate()?;

        let task = self
            .find_mut(id)
            .ok_or_else(|| format!("Task not found: {id}"))?;

        match &mut task.kind {
            TaskKind::Leaf { duration_minutes } => {
                *duration_minutes = draft.leaf_duration()?;
            }

            TaskKind::Parent { .. } => {
                if draft.duration_minutes.is_some() {
                    return Err("Parent duration is derived from its subtasks".into());
                }
            }
        }

        task.title = draft.title;

        Ok(())
    }

    pub fn delete(&mut self, id: &str) -> Result<(), String> {
        // Deleting a root removes its entire subtree.
        if let Some(index) = self.tasks.iter().position(|task| task.id == id) {
            self.tasks.remove(index);
            return Ok(());
        }

        for parent in &mut self.tasks {
            if let TaskKind::Parent { children } = &mut parent.kind
                && let Some(index) = children.iter().position(|child| child.id == id)
            {
                let removed = children.remove(index);

                // A parent must never have an empty child list.
                if children.is_empty() {
                    parent.kind = removed.kind;
                }

                return Ok(());
            }
        }

        Err(format!("Task not found: {id}"))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn draft(title: &str, duration: u32) -> TaskDraft {
        TaskDraft {
            title: title.into(),
            duration_minutes: Some(duration),
        }
    }

    fn rename(title: &str) -> TaskDraft {
        TaskDraft {
            title: title.into(),
            duration_minutes: None,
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
        assert_eq!(tasks[0].duration_minutes(), 30);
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

        assert!(store.create(draft("Rust", 0)).is_err());
        assert!(store.snapshot().is_empty());
    }

    #[test]
    fn rejects_missing_leaf_duration() {
        let mut store = TaskStore::default();

        assert!(store.create(rename("Rust")).is_err());
        assert!(store.snapshot().is_empty());
    }

    #[test]
    fn trims_title() {
        let mut store = TaskStore::default();

        store.create(draft("  Rust  ", 30)).unwrap();

        assert_eq!(store.snapshot()[0].title, "Rust");
    }

    #[test]
    fn updates_existing_task() {
        let mut store = TaskStore::default();

        store.create(draft("Old", 25)).unwrap();
        store.update("1", draft("New", 45)).unwrap();

        let tasks = store.snapshot();

        assert_eq!(tasks[0].id, "1");
        assert_eq!(tasks[0].title, "New");
        assert_eq!(tasks[0].duration_minutes(), 45);
    }

    #[test]
    fn invalid_update_preserves_original_task() {
        let mut store = TaskStore::default();

        store.create(draft("Original", 25)).unwrap();

        let before = store.snapshot();

        assert!(store.update("1", draft("", 50)).is_err());
        assert!(store.update("1", rename("New")).is_err());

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
        assert!(store.create_subtask("999", draft("Unknown", 25)).is_err());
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

    #[test]
    fn first_subtask_converts_leaf_to_parent() {
        let mut store = TaskStore::default();

        store.create(draft("Build Lokin", 60)).unwrap();

        store.create_subtask("1", draft("Backend", 25)).unwrap();

        let tasks = store.snapshot();

        assert_eq!(tasks.len(), 1);
        assert_eq!(tasks[0].id, "1");
        assert_eq!(tasks[0].title, "Build Lokin");
        assert_eq!(tasks[0].duration_minutes(), 25);

        let TaskKind::Parent { children } = &tasks[0].kind else {
            panic!("Expected a parent");
        };

        assert_eq!(children.len(), 1);
        assert_eq!(children[0].id, "2");
    }

    #[test]
    fn parent_duration_is_sum_of_children() {
        let mut store = TaskStore::default();

        store.create(draft("Build", 60)).unwrap();

        store.create_subtask("1", draft("Backend", 25)).unwrap();
        store.create_subtask("1", draft("Frontend", 45)).unwrap();

        assert_eq!(store.snapshot()[0].duration_minutes(), 70);
        assert_eq!(store.total_duration(), 70);
    }

    #[test]
    fn total_does_not_double_count_parent() {
        let mut store = TaskStore::default();

        store.create(draft("Build", 60)).unwrap();
        store.create_subtask("1", draft("Backend", 25)).unwrap();
        store.create_subtask("1", draft("Frontend", 45)).unwrap();
        store.create(draft("Read Rust", 20)).unwrap();

        assert_eq!(store.total_duration(), 90);
    }

    #[test]
    fn rejects_nested_subtasks_without_mutation() {
        let mut store = TaskStore::default();

        store.create(draft("Build", 60)).unwrap();
        store.create_subtask("1", draft("Backend", 25)).unwrap();

        let before = store.snapshot();

        assert!(store.create_subtask("2", draft("Nested", 10)).is_err());

        assert_eq!(store.snapshot(), before);
    }

    #[test]
    fn rejects_direct_parent_duration_update() {
        let mut store = TaskStore::default();

        store.create(draft("Build", 60)).unwrap();
        store.create_subtask("1", draft("Backend", 25)).unwrap();

        let before = store.snapshot();

        assert!(store.update("1", draft("Changed", 100)).is_err());
        assert_eq!(store.snapshot(), before);
    }

    #[test]
    fn permits_parent_rename() {
        let mut store = TaskStore::default();

        store.create(draft("Build", 60)).unwrap();
        store.create_subtask("1", draft("Backend", 25)).unwrap();

        store.update("1", rename("Build Lokin")).unwrap();

        assert_eq!(store.snapshot()[0].title, "Build Lokin");
        assert_eq!(store.total_duration(), 25);
    }

    #[test]
    fn updating_child_updates_parent_duration() {
        let mut store = TaskStore::default();

        store.create(draft("Build", 60)).unwrap();
        store.create_subtask("1", draft("Backend", 25)).unwrap();
        store.create_subtask("1", draft("Frontend", 45)).unwrap();

        store.update("2", draft("Rust backend", 40)).unwrap();

        assert_eq!(store.total_duration(), 85);
    }

    #[test]
    fn deleting_child_updates_parent_duration() {
        let mut store = TaskStore::default();

        store.create(draft("Build", 60)).unwrap();
        store.create_subtask("1", draft("Backend", 25)).unwrap();
        store.create_subtask("1", draft("Frontend", 45)).unwrap();

        store.delete("2").unwrap();

        assert_eq!(store.total_duration(), 45);

        assert!(matches!(store.snapshot()[0].kind, TaskKind::Parent { .. }));
    }

    #[test]
    fn deleting_last_child_restores_leaf() {
        let mut store = TaskStore::default();

        store.create(draft("Build", 60)).unwrap();
        store.create_subtask("1", draft("Backend", 25)).unwrap();

        store.delete("2").unwrap();

        let tasks = store.snapshot();

        assert_eq!(tasks[0].id, "1");
        assert_eq!(tasks[0].title, "Build");

        assert_eq!(
            tasks[0].kind,
            TaskKind::Leaf {
                duration_minutes: 25,
            }
        );
    }

    #[test]
    fn deleting_parent_removes_entire_subtree() {
        let mut store = TaskStore::default();

        store.create(draft("Build", 60)).unwrap();
        store.create_subtask("1", draft("Backend", 25)).unwrap();

        store.delete("1").unwrap();

        assert!(store.snapshot().is_empty());
        assert!(store.update("2", draft("Missing", 10)).is_err());
        assert_eq!(store.total_duration(), 0);
    }

    #[test]
    fn invalid_subtask_does_not_convert_leaf() {
        let mut store = TaskStore::default();

        store.create(draft("Build", 60)).unwrap();

        let before = store.snapshot();

        assert!(store.create_subtask("1", draft("Invalid", 0)).is_err());

        assert_eq!(store.snapshot(), before);
    }

    #[test]
    fn serializes_discriminated_task_tree() {
        let mut store = TaskStore::default();

        store.create(draft("Build", 60)).unwrap();
        store.create_subtask("1", draft("Backend", 25)).unwrap();

        let json = serde_json::to_value(store.snapshot()).unwrap();

        assert_eq!(json[0]["kind"], "parent");
        assert!(json[0].get("durationMinutes").is_none());
        assert_eq!(json[0]["children"][0]["kind"], "leaf");
        assert_eq!(json[0]["children"][0]["durationMinutes"], 25);
    }
}

use super::model::MoveDestination;

impl TaskStore {
    pub fn move_task(&mut self, id: &str, destination: MoveDestination) -> Result<(), String> {
        let parent_id = destination.parent_id.as_deref();
        let before_id = destination.before_id.as_deref();

        if parent_id == Some(id) {
            return Err("Cannot move a task inside itself".into());
        }

        if before_id == Some(id) {
            return Err("Cannot move a task before itself".into());
        }

        // Work on a candidate tree, not the live store.
        let mut candidate = self.tasks.clone();

        let task = take_task(&mut candidate, id, parent_id)?;

        match parent_id {
            None => {
                insert_before(&mut candidate, task, before_id)?;
            }

            Some(parent_id) => {
                if matches!(&task.kind, TaskKind::Parent { .. }) {
                    return Err("A parent cannot become a subtask".into());
                }

                let parent = candidate
                    .iter_mut()
                    .find(|task| task.id == parent_id)
                    .ok_or_else(|| "Destination must be a root task".to_string())?;

                match &mut parent.kind {
                    TaskKind::Leaf { .. } => {
                        if before_id.is_some() {
                            return Err("Invalid destination sibling".into());
                        }

                        parent.kind = TaskKind::Parent {
                            children: vec![task],
                        };
                    }

                    TaskKind::Parent { children } => {
                        insert_before(children, task, before_id)?;
                    }
                }
            }
        }

        // Commit only after every operation succeeds.
        self.tasks = candidate;

        Ok(())
    }
}

fn take_task(
    tasks: &mut Vec<Task>,
    id: &str,
    destination_parent_id: Option<&str>,
) -> Result<Task, String> {
    if let Some(index) = tasks.iter().position(|task| task.id == id) {
        return Ok(tasks.remove(index));
    }

    for parent in tasks.iter_mut() {
        if let TaskKind::Parent { children } = &mut parent.kind
            && let Some(index) = children.iter().position(|child| child.id == id)
        {
            let task = children.remove(index);

            // When reordering within the same parent,
            // the temporarily empty list will be refilled.
            let same_parent = destination_parent_id == Some(parent.id.as_str());

            if children.is_empty() && !same_parent {
                parent.kind = task.kind.clone();
            }

            return Ok(task);
        }
    }

    Err(format!("Task not found: {id}"))
}

fn insert_before(tasks: &mut Vec<Task>, task: Task, before_id: Option<&str>) -> Result<(), String> {
    let index = match before_id {
        None => tasks.len(),

        Some(id) => tasks
            .iter()
            .position(|task| task.id == id)
            .ok_or_else(|| "Invalid destination sibling".to_string())?,
    };

    tasks.insert(index, task);

    Ok(())
}

#[cfg(test)]
mod move_tests {
    use super::*;

    fn draft(title: &str, minutes: u32) -> TaskDraft {
        TaskDraft {
            title: title.into(),
            duration_minutes: Some(minutes),
        }
    }

    fn destination(parent_id: Option<&str>, before_id: Option<&str>) -> MoveDestination {
        MoveDestination {
            parent_id: parent_id.map(str::to_owned),
            before_id: before_id.map(str::to_owned),
        }
    }

    fn setup() -> TaskStore {
        let mut store = TaskStore::default();

        store.create(draft("Build Lokin", 60)).unwrap();
        store.create(draft("Interview", 45)).unwrap();
        store.create(draft("Read Rust", 20)).unwrap();

        store.create_subtask("1", draft("Backend", 25)).unwrap();

        store.create_subtask("1", draft("Frontend", 45)).unwrap();

        store
    }

    fn root_ids(store: &TaskStore) -> Vec<String> {
        store.snapshot().into_iter().map(|task| task.id).collect()
    }

    fn child_ids(store: &TaskStore, parent_id: &str) -> Vec<String> {
        let tasks = store.snapshot();

        let parent = tasks.into_iter().find(|task| task.id == parent_id).unwrap();

        let TaskKind::Parent { children } = parent.kind else {
            panic!("Expected parent");
        };

        children.into_iter().map(|task| task.id).collect()
    }

    #[test]
    fn moves_root_before_another_root() {
        let mut store = setup();

        store.move_task("3", destination(None, Some("1"))).unwrap();

        assert_eq!(root_ids(&store), ["3", "1", "2"]);
        assert_eq!(store.total_duration(), 135);
    }

    #[test]
    fn moves_parent_with_its_children() {
        let mut store = setup();

        store.move_task("1", destination(None, None)).unwrap();

        assert_eq!(root_ids(&store), ["2", "3", "1"]);
        assert_eq!(child_ids(&store, "1"), ["4", "5"]);
    }

    #[test]
    fn reorders_children() {
        let mut store = setup();

        store
            .move_task("5", destination(Some("1"), Some("4")))
            .unwrap();

        assert_eq!(child_ids(&store, "1"), ["5", "4"]);
        assert_eq!(store.total_duration(), 135);
    }

    #[test]
    fn promotes_subtask_to_root() {
        let mut store = setup();

        store.move_task("4", destination(None, Some("2"))).unwrap();

        assert_eq!(root_ids(&store), ["1", "4", "2", "3"]);
        assert_eq!(child_ids(&store, "1"), ["5"]);
        assert_eq!(store.total_duration(), 135);
    }

    #[test]
    fn moves_subtask_between_parents() {
        let mut store = setup();

        store
            .create_subtask("2", draft("System design", 45))
            .unwrap();

        store
            .move_task("4", destination(Some("2"), Some("6")))
            .unwrap();

        assert_eq!(child_ids(&store, "1"), ["5"]);
        assert_eq!(child_ids(&store, "2"), ["4", "6"]);
        assert_eq!(store.total_duration(), 135);
    }

    #[test]
    fn standalone_root_can_become_subtask() {
        let mut store = setup();

        store.move_task("3", destination(Some("1"), None)).unwrap();

        assert_eq!(root_ids(&store), ["1", "2"]);
        assert_eq!(child_ids(&store, "1"), ["4", "5", "3"]);
        assert_eq!(store.total_duration(), 135);
    }

    #[test]
    fn moving_into_leaf_converts_destination_to_parent() {
        let mut store = setup();

        store.move_task("3", destination(Some("2"), None)).unwrap();

        assert_eq!(root_ids(&store), ["1", "2"]);
        assert_eq!(child_ids(&store, "2"), ["3"]);
        assert_eq!(store.total_duration(), 90);
    }

    #[test]
    fn moving_last_child_restores_source_as_leaf() {
        let mut store = setup();

        store.delete("5").unwrap();

        store.move_task("4", destination(None, None)).unwrap();

        let tasks = store.snapshot();

        assert_eq!(
            tasks[0].kind,
            TaskKind::Leaf {
                duration_minutes: 25,
            }
        );

        assert_eq!(root_ids(&store), ["1", "2", "3", "4"]);
        assert_eq!(store.total_duration(), 115);
    }

    #[test]
    fn reordering_only_child_keeps_parent() {
        let mut store = setup();

        store.delete("5").unwrap();

        store.move_task("4", destination(Some("1"), None)).unwrap();

        assert_eq!(child_ids(&store, "1"), ["4"]);
        assert_eq!(store.total_duration(), 90);
    }

    #[test]
    fn rejects_nesting_parent_without_mutation() {
        let mut store = setup();
        let before = store.snapshot();

        assert!(store.move_task("1", destination(Some("2"), None),).is_err());

        assert_eq!(store.snapshot(), before);
    }

    #[test]
    fn rejects_invalid_destinations_without_mutation() {
        let mut store = setup();
        let before = store.snapshot();

        for invalid in [
            destination(Some("4"), None),
            destination(Some("3"), None),
            destination(None, Some("3")),
            destination(None, Some("999")),
            destination(Some("999"), None),
            destination(Some("1"), Some("999")),
        ] {
            assert!(store.move_task("3", invalid).is_err());
            assert_eq!(store.snapshot(), before);
        }

        assert!(store.move_task("999", destination(None, None),).is_err());

        assert_eq!(store.snapshot(), before);
    }
}
