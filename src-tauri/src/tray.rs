use tauri::{
    AppHandle,
    image::Image,
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
};

use crate::popover;

const TRAY_ID: &str = "lokin-tray";

pub fn setup(app: &AppHandle) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Open Lokin", true, None::<&str>)?;

    let hide = MenuItem::with_id(app, "hide", "Hide Lokin", true, None::<&str>)?;

    let quit = MenuItem::with_id(app, "quit", "Quit Lokin", true, None::<&str>)?;

    let menu = Menu::with_items(app, &[&open, &hide, &quit])?;

    #[cfg(target_os = "macos")]
    let icon = Image::from_bytes(include_bytes!("../icons/tray/20x20.png"))?;

    #[cfg(not(target_os = "macos"))]
    let icon = Image::from_bytes(include_bytes!("../icons/32x32.png"))?;

    let builder = TrayIconBuilder::with_id(TRAY_ID);

    #[cfg(target_os = "macos")]
    let builder = builder.icon_templated(icon);

    #[cfg(not(target_os = "macos"))]
    let builder = builder.icon(icon);

    builder
        .tooltip("Lokin")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| {
            let result = match event.id.as_ref() {
                "open" => popover::show_centered(app),
                "hide" => popover::hide(app),

                "quit" => {
                    app.exit(0);
                    Ok(())
                }

                _ => Ok(()),
            };

            if let Err(error) = result {
                eprintln!("Tray menu error: {error}");
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                position,
                rect,
                ..
            } = event
                && let Err(error) = popover::toggle(tray.app_handle(), position, rect)
            {
                eprintln!("Tray click error: {error}");
            }
        })
        .build(app)?;

    Ok(())
}
