use serde_json::json;
use tauri::{AppHandle, Emitter};
use tauri_plugin_updater::UpdaterExt;

const UPDATER_PUBLIC_KEY: &str =
  "dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6IDg2QzRDRUYwMDAwRTU3NzAKUldSd1Z3NEE4TTdFaGtRUXRiNUo1SFRGZlNoaENyL0x5RHNZS2FQeHdRR0VzWkxIYVArSTNRN1YK";

fn default_update_feed() -> &'static str {
  option_env!("AUDIO_REACTIVE_UPDATE_ENDPOINT").unwrap_or("")
}

fn emit_update_status(app: &AppHandle, payload: serde_json::Value) {
  let _ = app.emit("updater://status", payload);
}

fn updater_error<E: std::fmt::Display>(error: E) -> String {
  error.to_string()
}

#[tauri::command]
async fn run_update(app: AppHandle, feed_url: Option<String>) -> Result<(), String> {
  let endpoint = feed_url
    .unwrap_or_else(|| default_update_feed().to_string())
    .trim()
    .to_string();

  if endpoint.is_empty() {
    let message = "Configura antes la URL de latest.json del release feed.";
    emit_update_status(&app, json!({ "state": "error", "detail": message }));
    return Err(message.to_string());
  }

  emit_update_status(
    &app,
    json!({
      "state": "checking",
      "detail": "Comprobando si hay una version nueva..."
    }),
  );

  let updater = app
    .updater_builder()
    .pubkey(UPDATER_PUBLIC_KEY)
    .endpoints(vec![endpoint.parse().map_err(updater_error)?])
    .map_err(updater_error)?
    .build()
    .map_err(updater_error)?;

  let Some(update) = updater.check().await.map_err(updater_error)? else {
    emit_update_status(
      &app,
      json!({
        "state": "latest",
        "detail": "Ya tienes la ultima version publicada."
      }),
    );
    return Ok(());
  };

  emit_update_status(
    &app,
    json!({
      "state": "available",
      "detail": "Hay una nueva version lista para descargar.",
      "version": update.version,
      "currentVersion": update.current_version,
      "body": update.body,
      "date": update.date.map(|date| date.to_string())
    }),
  );

  let version = update.version.clone();
  let progress_version = version.clone();
  let finish_version = version.clone();
  let mut started = false;
  let mut downloaded = 0usize;
  let app_for_progress = app.clone();
  let app_for_finish = app.clone();

  update
    .download_and_install(
      move |chunk_length, content_length| {
        if !started {
          started = true;
          emit_update_status(
            &app_for_progress,
            json!({
              "state": "downloading",
              "detail": "Descargando actualizacion...",
              "version": progress_version.as_str(),
              "downloaded": 0,
              "contentLength": content_length
            }),
          );
        }

        downloaded += chunk_length;
        emit_update_status(
          &app_for_progress,
            json!({
              "state": "downloading",
              "detail": "Descargando actualizacion...",
              "version": progress_version.as_str(),
              "downloaded": downloaded,
              "contentLength": content_length
            }),
        );
      },
      move || {
        emit_update_status(
          &app_for_finish,
          json!({
            "state": "ready",
            "detail": "Actualizacion instalada. Reiniciando la app...",
            "version": finish_version.as_str()
          }),
        );
      },
    )
    .await
    .map_err(updater_error)?;

  app.restart();
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_process::init())
    .setup(|app| {
      #[cfg(desktop)]
      app.handle().plugin(
        tauri_plugin_updater::Builder::new()
          .pubkey(UPDATER_PUBLIC_KEY)
          .build(),
      )?;

      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }

      Ok(())
    })
    .invoke_handler(tauri::generate_handler![run_update])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
