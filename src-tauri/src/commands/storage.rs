//! File-backed storage for saved games and their analyses.
//!
//! Rust owns only what the webview cannot do: durable files in the platform
//! app-data directory. It deliberately knows nothing about game schemas,
//! signatures or duplicate rules — it stores opaque JSON documents, and the
//! tested TypeScript logic stays in `src/storage/`.
//!
//! Safety: the document id is validated here (never trust a path from the
//! webview), and every write is temp-file + fsync + atomic rename.

use std::fs;
use std::io::Write;
use std::path::PathBuf;

use tauri::{AppHandle, Manager};

/// Only these two document kinds exist; anything else is rejected.
fn folder_for(kind: &str) -> Option<&'static str> {
    match kind {
        "games" => Some("games"),
        "analysis" => Some("analysis"),
        _ => None,
    }
}

/// A document id is a UUID: 8-4-4-4-12 lowercase hex. This is the only shape
/// ever turned into a file name, which is what blocks `../` traversal.
fn is_document_id(id: &str) -> bool {
    let bytes = id.as_bytes();
    if bytes.len() != 36 {
        return false;
    }
    for (index, byte) in bytes.iter().enumerate() {
        let separator = matches!(index, 8 | 13 | 18 | 23);
        if separator {
            if *byte != b'-' {
                return false;
            }
        } else if !byte.is_ascii_hexdigit() || byte.is_ascii_uppercase() {
            return false;
        }
    }
    true
}

fn storage_dir(app: &AppHandle, kind: &str) -> Result<PathBuf, String> {
    let folder = folder_for(kind).ok_or_else(|| format!("unknown storage kind: {kind}"))?;
    let base = app
        .path()
        .app_data_dir()
        .map_err(|error| format!("app data directory unavailable: {error}"))?;
    let dir = base.join(folder);
    fs::create_dir_all(&dir).map_err(|error| format!("cannot create {}: {error}", dir.display()))?;
    Ok(dir)
}

fn document_path(app: &AppHandle, kind: &str, id: &str) -> Result<PathBuf, String> {
    if !is_document_id(id) {
        return Err("invalid document id".to_string());
    }
    Ok(storage_dir(app, kind)?.join(format!("{id}.json")))
}

/// Read one document. Missing or unreadable files are `None`, matching the
/// existing store's behaviour (one damaged game must not break the list).
#[tauri::command]
pub fn storage_read(app: AppHandle, kind: String, id: String) -> Result<Option<String>, String> {
    let path = document_path(&app, &kind, &id)?;
    match fs::read_to_string(&path) {
        Ok(contents) => Ok(Some(contents)),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(_) => Ok(None),
    }
}

/// Write one document atomically: temp file in the same directory, fsync,
/// rename over the destination, then fsync the directory where supported.
#[tauri::command]
pub fn storage_write(
    app: AppHandle,
    kind: String,
    id: String,
    contents: String,
) -> Result<(), String> {
    let destination = document_path(&app, &kind, &id)?;
    let dir = destination
        .parent()
        .ok_or_else(|| "document path has no parent".to_string())?
        .to_path_buf();

    let temp = dir.join(format!(".tmp-{id}-{}", std::process::id()));
    let write_result = (|| -> Result<(), String> {
        let mut file = fs::File::create(&temp)
            .map_err(|error| format!("cannot create temp file: {error}"))?;
        file.write_all(contents.as_bytes())
            .map_err(|error| format!("cannot write temp file: {error}"))?;
        file.write_all(b"\n")
            .map_err(|error| format!("cannot write temp file: {error}"))?;
        file.sync_all()
            .map_err(|error| format!("cannot flush temp file: {error}"))?;
        drop(file);
        fs::rename(&temp, &destination)
            .map_err(|error| format!("cannot replace {}: {error}", destination.display()))?;
        if let Ok(handle) = fs::File::open(&dir) {
            // Android may refuse directory fsync; the file itself is already
            // durable, so this failure is not fatal.
            let _ = handle.sync_all();
        }
        Ok(())
    })();

    if write_result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    write_result
}

#[tauri::command]
pub fn storage_delete(app: AppHandle, kind: String, id: String) -> Result<bool, String> {
    let path = document_path(&app, &kind, &id)?;
    match fs::remove_file(&path) {
        Ok(()) => Ok(true),
        Err(_) => Ok(false),
    }
}

/// Every `<uuid>.json` document in the folder, as raw JSON strings.
/// Damaged files are skipped rather than failing the whole listing.
#[tauri::command]
pub fn storage_list(app: AppHandle, kind: String) -> Result<Vec<String>, String> {
    let dir = storage_dir(&app, &kind)?;
    let entries =
        fs::read_dir(&dir).map_err(|error| format!("cannot read {}: {error}", dir.display()))?;

    let mut documents = Vec::new();
    for entry in entries.flatten() {
        let name = entry.file_name();
        let name = name.to_string_lossy();
        let Some(stem) = name.strip_suffix(".json") else {
            continue;
        };
        if !is_document_id(stem) {
            continue;
        }
        if let Ok(contents) = fs::read_to_string(entry.path()) {
            documents.push(contents);
        }
    }
    Ok(documents)
}

/// Absolute path of the storage root, useful for diagnostics and for showing
/// the user where their games live.
#[tauri::command]
pub fn storage_root(app: AppHandle) -> Result<String, String> {
    let base = app
        .path()
        .app_data_dir()
        .map_err(|error| format!("app data directory unavailable: {error}"))?;
    Ok(base.to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::is_document_id;

    #[test]
    fn accepts_lowercase_uuid() {
        assert!(is_document_id("ce43ae12-f95b-44d7-8004-7bcba21ab598"));
    }

    #[test]
    fn rejects_traversal_and_junk() {
        assert!(!is_document_id("../escape"));
        assert!(!is_document_id("ce43ae12-f95b-44d7-8004-7bcba21ab59"));
        assert!(!is_document_id("ce43ae12-f95b-44d7-8004-7bcba21ab5981"));
        assert!(!is_document_id("CE43AE12-F95B-44D7-8004-7BCBA21AB598"));
        assert!(!is_document_id("ce43ae12_f95b_44d7_8004_7bcba21ab598"));
        assert!(!is_document_id(""));
    }
}
