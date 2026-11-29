mod popover;
mod tray;

use tauri::WindowEvent;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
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
