mod planner;
mod popover;
mod tray;

use planner::PlannerState;
use tauri::WindowEvent;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(PlannerState::default())
        .invoke_handler(tauri::generate_handler![
            planner::commands::list_tasks,
            planner::commands::create_task,
            planner::commands::create_subtask,
            planner::commands::update_task,
            planner::commands::delete_task,
            planner::commands::get_total_duration,
            planner::commands::move_task,
        ])
        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);

            tray::setup(app.handle())?;

            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() != "main" {
                return;
            }

            match event {
                WindowEvent::Focused(false) => {
                    if let Err(error) = window.hide() {
                        eprintln!("Failed to hide popover: {error}");
                    }
                }

                WindowEvent::CloseRequested { api, .. } => {
                    api.prevent_close();

                    if let Err(error) = window.hide() {
                        eprintln!("Failed to hide window: {error}");
                    }
                }

                _ => {}
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running Lokin");
}
