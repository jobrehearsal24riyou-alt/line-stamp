use std::{
    fs::{self, OpenOptions},
    io::Write,
    path::{Component, Path, PathBuf},
    sync::atomic::{AtomicU64, Ordering},
    time::{SystemTime, UNIX_EPOCH},
};
use tauri::Manager;

static IMAGE_SEQUENCE: AtomicU64 = AtomicU64::new(0);
const MAX_IMAGE_BYTES: usize = 20 * 1024 * 1024;

fn image_extension(bytes: &[u8]) -> Result<&'static str, String> {
    if bytes.len() > MAX_IMAGE_BYTES {
        return Err("基準画像は20MB以下にしてください。".into());
    }
    if bytes.starts_with(b"\x89PNG\r\n\x1a\n") {
        Ok("png")
    } else if bytes.starts_with(&[0xff, 0xd8, 0xff]) {
        Ok("jpg")
    } else if bytes.len() >= 12 && &bytes[..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        Ok("webp")
    } else {
        Err("PNG・JPEG・WebPの画像を選択してください。".into())
    }
}

fn reference_root(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    app.path()
        .picture_dir()
        .map(|path| path.join("Line_stamps").join("original_characters"))
        .map_err(|error| format!("基準画像の保存先を取得できません: {error}"))
}

fn reference_filename(relative: &str) -> Result<&str, String> {
    let path = Path::new(relative);
    let mut components = path.components();
    match (components.next(), components.next(), components.next()) {
        (Some(Component::Normal(folder)), Some(Component::Normal(file)), None)
            if folder == "original_characters" =>
        {
            file.to_str().ok_or_else(|| "画像のパスが不正です。".into())
        }
        _ => Err("画像のパスが不正です。".into()),
    }
}

#[tauri::command]
pub async fn save_character_reference(
    app: tauri::AppHandle,
    bytes: Vec<u8>,
) -> Result<String, String> {
    let extension = image_extension(&bytes)?;
    let root = reference_root(&app)?;
    fs::create_dir_all(&root).map_err(|error| format!("画像の保存先を作成できません: {error}"))?;
    let time = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|error| error.to_string())?
        .as_nanos();
    let sequence = IMAGE_SEQUENCE.fetch_add(1, Ordering::Relaxed);
    let filename = format!(
        "character-{time}-{}-{sequence}.{extension}",
        std::process::id()
    );
    let path = root.join(&filename);
    // 新しいファイルに書き込み、保存済み画像を同時操作で上書きしない。
    let mut file = OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&path)
        .map_err(|error| format!("画像を保存できません: {error}"))?;
    if let Err(error) = file.write_all(&bytes).and_then(|_| file.sync_all()) {
        drop(file);
        let _ = fs::remove_file(&path);
        return Err(format!("画像を保存できません: {error}"));
    }
    Ok(format!("original_characters/{filename}"))
}

#[tauri::command]
pub async fn read_character_reference(
    app: tauri::AppHandle,
    relative_path: String,
) -> Result<Vec<u8>, String> {
    let filename = reference_filename(&relative_path)?;
    let root = reference_root(&app)?
        .canonicalize()
        .map_err(|_| "基準画像が見つかりません。画像を再登録してください。".to_string())?;
    let path = root
        .join(filename)
        .canonicalize()
        .map_err(|_| "基準画像が見つかりません。画像を再登録してください。".to_string())?;
    if path.parent() != Some(root.as_path()) {
        return Err("画像のパスが不正です。".into());
    }
    let length = fs::metadata(&path)
        .map_err(|error| error.to_string())?
        .len();
    if length > MAX_IMAGE_BYTES as u64 {
        return Err("基準画像は20MB以下にしてください。".into());
    }
    let bytes = fs::read(path).map_err(|error| format!("基準画像を読み込めません: {error}"))?;
    image_extension(&bytes)?;
    Ok(bytes)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_paths_outside_reference_folder() {
        for path in [
            "../secret.png",
            "original_characters/../secret.png",
            "C:/secret.png",
            "other/image.png",
        ] {
            assert!(reference_filename(path).is_err());
        }
        assert_eq!(
            reference_filename("original_characters/test.png").ok(),
            Some("test.png")
        );
    }

    #[test]
    fn detects_supported_image_headers() {
        assert_eq!(image_extension(b"\x89PNG\r\n\x1a\n").ok(), Some("png"));
        assert_eq!(image_extension(&[0xff, 0xd8, 0xff]).ok(), Some("jpg"));
        assert_eq!(image_extension(b"RIFF0000WEBP").ok(), Some("webp"));
        assert!(image_extension(b"not an image").is_err());
    }
}
