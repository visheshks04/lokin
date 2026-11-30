use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Task {
    pub id: String,
    pub title: String,

    #[serde(flatten)]
    pub kind: TaskKind,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum TaskKind {
    Leaf {
        #[serde(rename = "durationMinutes")]
        duration_minutes: u32,
    },
    Parent {
        children: Vec<Task>,
    },
}

impl Task {
    pub fn leaf(id: String, title: String, duration_minutes: u32) -> Self {
        Self {
            id,
            title,
            kind: TaskKind::Leaf { duration_minutes },
        }
    }

    pub fn duration_minutes(&self) -> u64 {
        match &self.kind {
            TaskKind::Leaf { duration_minutes } => u64::from(*duration_minutes),

            TaskKind::Parent { children } => children.iter().map(Task::duration_minutes).sum(),
        }
    }
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TaskDraft {
    pub title: String,
    pub duration_minutes: Option<u32>,
}

impl TaskDraft {
    pub fn validate(mut self) -> Result<Self, String> {
        self.title = self.title.trim().to_owned();

        if self.title.is_empty() {
            return Err("Task title cannot be empty".into());
        }

        if self.duration_minutes == Some(0) {
            return Err("Task duration must be greater than zero".into());
        }

        Ok(self)
    }

    pub fn leaf_duration(&self) -> Result<u32, String> {
        self.duration_minutes
            .ok_or_else(|| "A standalone task requires a duration".into())
    }
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MoveDestination {
    pub parent_id: Option<String>,
    pub before_id: Option<String>,
}
