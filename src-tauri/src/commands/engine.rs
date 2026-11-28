//! Native side of the `EngineTransport` seam.
//!
//! The Rust layer owns exactly one thing: the Stockfish process. It spawns it,
//! pumps its stdout/stderr to the webview as events, and kills it. It knows
//! nothing about UCI semantics, analysis queues or chess rules — those stay in
//! the tested TypeScript services.
//!
//! Event contract (mirrors `src/engine/tauriEngineTransport.ts`):
//!   engine://line   { id: number, line: string }   stdout, one line at a time
//!   engine://stderr { id: number, line: string }   diagnostic only
//!   engine://exit   { id: number }                 process is gone

use std::collections::HashMap;
use std::io::{BufRead, BufReader, Read, Write};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Mutex;

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};

pub const EVENT_LINE: &str = "engine://line";
pub const EVENT_STDERR: &str = "engine://stderr";
pub const EVENT_EXIT: &str = "engine://exit";

struct EngineHandle {
    child: Child,
    stdin: ChildStdin,
}

/// One persistent engine per id. `AnalysisService`'s serialized queue is what
/// guarantees the app never needs more than one at a time.
#[derive(Default)]
pub struct EngineState {
    next_id: AtomicU64,
    engines: Mutex<HashMap<u64, EngineHandle>>,
}

#[derive(Clone, Serialize)]
struct LinePayload {
    id: u64,
    line: String,
}

#[derive(Clone, Serialize)]
struct ExitPayload {
    id: u64,
}

fn lock_engines(
    state: &EngineState,
) -> Result<std::sync::MutexGuard<'_, HashMap<u64, EngineHandle>>, String> {
    state
        .engines
        .lock()
        .map_err(|_| "engine state is poisoned".to_string())
}

/// Read a piped stream line by line and forward each line as an event.
/// `emit_exit` is set only for stdout: its EOF is our signal that the process
/// is gone, which is what `EngineTransport::waitForExit` resolves on.
fn spawn_line_reader<R: Read + Send + 'static>(
    app: AppHandle,
    id: u64,
    stream: R,
    event: &'static str,
    emit_exit: bool,
) {
    std::thread::spawn(move || {
        let reader = BufReader::new(stream);
        for line in reader.lines() {
            match line {
                Ok(line) => {
                    // Strip a trailing CR (Stockfish emits CRLF on Windows).
                    let line = line.strip_suffix('\r').unwrap_or(&line).to_string();
                    let _ = app.emit(event, LinePayload { id, line });
                }
                Err(_) => break,
            }
        }
        if emit_exit {
            let _ = app.emit(EVENT_EXIT, ExitPayload { id });
        }
    });
}

#[tauri::command]
pub fn engine_spawn(
    path: String,
    app: AppHandle,
    state: tauri::State<'_, EngineState>,
) -> Result<u64, String> {
    let mut command = Command::new(&path);
    if let Some(parent) = std::path::Path::new(&path).parent() {
        command.current_dir(parent);
    }
    let mut child = command
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|error| format!("failed to start engine at {path}: {error}"))?;

    let stdin = child
        .stdin
        .take()
        .ok_or_else(|| "engine stdin unavailable".to_string())?;
    let stdout = child
        .stdout
        .take()
        .ok_or_else(|| "engine stdout unavailable".to_string())?;
    let stderr = child
        .stderr
        .take()
        .ok_or_else(|| "engine stderr unavailable".to_string())?;

    let id = state.next_id.fetch_add(1, Ordering::Relaxed) + 1;

    spawn_line_reader(app.clone(), id, stdout, EVENT_LINE, true);
    spawn_line_reader(app, id, stderr, EVENT_STDERR, false);

    lock_engines(&state)?.insert(id, EngineHandle { child, stdin });
    Ok(id)
}

#[tauri::command]
pub fn engine_write(
    id: u64,
    command: String,
    state: tauri::State<'_, EngineState>,
) -> Result<(), String> {
    let mut engines = lock_engines(&state)?;
    let handle = engines
        .get_mut(&id)
        .ok_or_else(|| format!("engine {id} is not running"))?;

    let line = if command.ends_with('\n') {
        command
    } else {
        format!("{command}\n")
    };

    handle
        .stdin
        .write_all(line.as_bytes())
        .and_then(|_| handle.stdin.flush())
        .map_err(|error| format!("failed to write to engine {id}: {error}"))
}

/// Kill and reap. Returns false when the id was already gone, so the caller can
/// treat double-kill as success.
#[tauri::command]
pub fn engine_kill(id: u64, state: tauri::State<'_, EngineState>) -> Result<bool, String> {
    let handle = lock_engines(&state)?.remove(&id);
    let Some(mut handle) = handle else {
        return Ok(false);
    };
    let _ = handle.child.kill();
    let _ = handle.child.wait();
    Ok(true)
}

#[tauri::command]
pub fn engine_running(id: u64, state: tauri::State<'_, EngineState>) -> Result<bool, String> {
    let mut engines = lock_engines(&state)?;
    let Some(handle) = engines.get_mut(&id) else {
        return Ok(false);
    };
    match handle.child.try_wait() {
        Ok(Some(_)) => Ok(false),
        Ok(None) => Ok(true),
        Err(_) => Ok(false),
    }
}

/// Where the bundled Stockfish sidecar lives, falling back to PATH.
/// Replaces the old `$HOME/ChessAI/...` guess for packaged builds.
#[tauri::command]
pub fn engine_location(app: AppHandle) -> Option<String> {
    #[cfg(target_os = "android")]
    {
        // Android extracts jniLibs into nativeLibraryDir. The bundled Stockfish
        // executable sits beside the Tauri cdylib and runs from that directory.
        if let Ok(maps) = std::fs::read_to_string("/proc/self/maps") {
            for line in maps.lines() {
                let Some(path) = line.split_whitespace().last() else { continue };
                let path = path.strip_suffix(" (deleted)").unwrap_or(path);
                if path.ends_with("/libchess_ai_analyzer_lib.so") {
                    if let Some(parent) = std::path::Path::new(path).parent() {
                        let stockfish = parent.join("libstockfish.so");
                        if stockfish.is_file() {
                            return Some(stockfish.to_string_lossy().into_owned());
                        }
                    }
                }
            }
        }
    }

    let bundled = app
        .path()
        .resolve("binaries/stockfish", tauri::path::BaseDirectory::Resource)
        .ok();
    if let Some(path) = bundled {
        if path.is_file() {
            return Some(path.to_string_lossy().into_owned());
        }
    }

    let executable = if cfg!(windows) {
        "stockfish.exe"
    } else {
        "stockfish"
    };
    for dir in std::env::split_paths(&std::env::var_os("PATH")?) {
        let candidate = dir.join(executable);
        if candidate.is_file() {
            return Some(candidate.to_string_lossy().into_owned());
        }
    }
    None
}
