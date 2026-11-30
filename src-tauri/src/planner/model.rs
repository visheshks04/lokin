use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Task {
    pub id: String,
    pub title: String,
    pub duration_minutes: u32,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TaskDraft {
    pub title: String,
    pub duration_minutes: u32,
}

impl TaskDraft {
    pub fn validate(mut self) -> Result<Self, String> {
        self.title = self.title.trim().to_owned();

        if self.title.is_empty() {
            return Err("Task title cannot be empty".into());
        }

        if self.duration_minutes == 0 {
            return Err("Task duration must be greater than zero".into());
        }

        Ok(self)
    }
}
