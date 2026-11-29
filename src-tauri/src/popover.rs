use tauri::{
    AppHandle, LogicalSize, Manager, PhysicalPosition, PhysicalRect, PhysicalSize, Rect,
    WebviewWindow,
};

const WINDOW_LABEL: &str = "main";

const POPOVER_WIDTH: f64 = 380.0;
const POPOVER_HEIGHT: f64 = 480.0;
const POPOVER_GAP: f64 = 6.0;

fn window(app: &AppHandle) -> Option<WebviewWindow> {
    app.get_webview_window(WINDOW_LABEL)
}

pub fn hide(app: &AppHandle) -> tauri::Result<()> {
    if let Some(window) = window(app) {
        window.hide()?;
    }

    Ok(())
}

pub fn show_centered(app: &AppHandle) -> tauri::Result<()> {
    if let Some(window) = window(app) {
        window.center()?;
        window.show()?;
        window.set_focus()?;
    }

    Ok(())
}

pub fn toggle(
    app: &AppHandle,
    cursor: PhysicalPosition<f64>,
    tray_rect: Rect,
) -> tauri::Result<()> {
    if let Some(window) = window(app)
        && window.is_visible()?
    {
        window.hide()?;
        return Ok(());
    }

    show_at_tray(app, cursor, tray_rect)
}

fn show_at_tray(
    app: &AppHandle,
    cursor: PhysicalPosition<f64>,
    tray_rect: Rect,
) -> tauri::Result<()> {
    let Some(window) = window(app) else {
        return Ok(());
    };

    let monitor = app.monitor_from_point(cursor.x, cursor.y)?;

    let Some(monitor) = monitor.or(app.primary_monitor()?) else {
        return show_centered(app);
    };

    let scale = monitor.scale_factor();

    let tray = PhysicalRect {
        position: tray_rect.position.to_physical::<i32>(scale),
        size: tray_rect.size.to_physical::<u32>(scale),
    };

    let desired_size: PhysicalSize<u32> =
        LogicalSize::new(POPOVER_WIDTH, POPOVER_HEIGHT).to_physical(scale);

    let work_area = monitor.work_area();

    let size = PhysicalSize::new(
        desired_size.width.min(work_area.size.width),
        desired_size.height.min(work_area.size.height),
    );

    let gap = (POPOVER_GAP * scale).round() as i32;

    let position = calculate_position(work_area, &tray, size, gap);

    window.set_position(position)?;
    window.set_size(size)?;
    window.show()?;
    window.set_focus()?;

    Ok(())
}

fn calculate_position(
    work_area: &PhysicalRect<i32, u32>,
    tray: &PhysicalRect<i32, u32>,
    size: PhysicalSize<u32>,
    gap: i32,
) -> PhysicalPosition<i32> {
    let left = work_area.position.x;
    let top = work_area.position.y;

    let right = left + work_area.size.width as i32;
    let bottom = top + work_area.size.height as i32;

    let width = size.width as i32;
    let height = size.height as i32;

    let tray_center_x = tray.position.x + tray.size.width as i32 / 2;

    let x = (tray_center_x - width / 2).clamp(left, (right - width).max(left));

    let below = tray.position.y + tray.size.height as i32 + gap;

    let above = tray.position.y - height - gap;

    let preferred_y = if below + height <= bottom {
        below
    } else {
        above
    };

    let y = preferred_y.clamp(top, (bottom - height).max(top));

    PhysicalPosition::new(x, y)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn rect(x: i32, y: i32, width: u32, height: u32) -> PhysicalRect<i32, u32> {
        PhysicalRect {
            position: PhysicalPosition::new(x, y),
            size: PhysicalSize::new(width, height),
        }
    }

    #[test]
    fn places_popover_below_top_tray() {
        let work = rect(0, 24, 1440, 876);
        let tray = rect(1000, 0, 20, 24);

        let position = calculate_position(&work, &tray, PhysicalSize::new(380, 480), 6);

        assert_eq!(position, PhysicalPosition::new(820, 30));
    }

    #[test]
    fn clamps_popover_to_right_edge() {
        let work = rect(0, 24, 1440, 876);
        let tray = rect(1410, 0, 20, 24);

        let position = calculate_position(&work, &tray, PhysicalSize::new(380, 480), 6);

        assert_eq!(position.x, 1060);
    }

    #[test]
    fn places_popover_above_bottom_tray() {
        let work = rect(0, 0, 1440, 860);
        let tray = rect(1000, 860, 20, 40);

        let position = calculate_position(&work, &tray, PhysicalSize::new(380, 480), 6);

        assert_eq!(position.y, 374);
    }

    #[test]
    fn supports_negative_monitor_coordinates() {
        let work = rect(-1920, 24, 1920, 1056);
        let tray = rect(-1910, 0, 20, 24);

        let position = calculate_position(&work, &tray, PhysicalSize::new(380, 480), 6);

        assert_eq!(position.x, -1920);
        assert_eq!(position.y, 30);
    }
}
