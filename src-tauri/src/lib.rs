mod commands;

use commands::engine::EngineState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(EngineState::default())
        .invoke_handler(tauri::generate_handler![
            commands::engine::engine_spawn,
            commands::engine::engine_write,
            commands::engine::engine_kill,
            commands::engine::engine_running,
            commands::engine::engine_location,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Chess AI Analyzer");
}
