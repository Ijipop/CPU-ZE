import { useEffect, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { getVersion } from "@tauri-apps/api/app";
import { exit } from "@tauri-apps/plugin-process";
import { TitleBarMenu } from "./TitleBarMenu";
import { hideMainWindowToTray } from "../hooks/useMinimizeToTray";
import { useLocale } from "../i18n/LocaleContext";
import type { UpdateStatus } from "../hooks/useUpdater";

interface TitleBarProps {
  compact: boolean;
  version: string;
  onToggleCompact: () => void;
  onOpenHelp: () => void;
  onOpenAbout: () => void;
  minimizeToTray: boolean;
  onToggleMinimizeToTray: (next: boolean) => void;
  startCompact: boolean;
  onToggleStartCompact: (next: boolean) => void;
  alwaysOnTop: boolean;
  onToggleAlwaysOnTop: (next: boolean) => void;
  updateStatus: UpdateStatus;
  updateMessage: string | null;
  onCheckUpdate: () => void;
}

export function TitleBar({
  compact,
  version,
  onToggleCompact,
  onOpenHelp,
  onOpenAbout,
  minimizeToTray,
  onToggleMinimizeToTray,
  startCompact,
  onToggleStartCompact,
  alwaysOnTop,
  onToggleAlwaysOnTop,
  updateStatus,
  updateMessage,
  onCheckUpdate,
}: TitleBarProps) {
  const win = getCurrentWindow();
  const { t } = useLocale();
  const [maximized, setMaximized] = useState(false);
  const maxTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    void (async () => {
      setMaximized(await win.isMaximized());
      unlisten = await win.onResized(() => {
        if (maxTimer.current !== undefined) {
          window.clearTimeout(maxTimer.current);
        }
        maxTimer.current = window.setTimeout(() => {
          maxTimer.current = undefined;
          void (async () => {
            const next = await win.isMaximized();
            setMaximized((prev) => (prev === next ? prev : next));
          })();
        }, 180);
      });
    })();
    return () => {
      unlisten?.();
      if (maxTimer.current !== undefined) {
        window.clearTimeout(maxTimer.current);
      }
    };
  }, [win]);

  return (
    <div className={`titlebar ${compact ? "titlebar-compact" : ""}`}>
      <div className="titlebar-drag" data-tauri-drag-region>
        <span className="titlebar-brand" data-tauri-drag-region>
          CPU-ZE
        </span>
        {!compact && (
          <>
            <span className="titlebar-sub" data-tauri-drag-region>
              {t("brand.sub")}
            </span>
            <span className="titlebar-version mono" data-tauri-drag-region>
              v{version || "…"}
            </span>
          </>
        )}
      </div>

      <div className="titlebar-controls">
        {!compact && (
          <TitleBarMenu
            onOpenHelp={onOpenHelp}
            onOpenAbout={onOpenAbout}
            minimizeToTray={minimizeToTray}
            onToggleMinimizeToTray={onToggleMinimizeToTray}
            startCompact={startCompact}
            onToggleStartCompact={onToggleStartCompact}
            alwaysOnTop={alwaysOnTop}
            onToggleAlwaysOnTop={onToggleAlwaysOnTop}
            updateStatus={updateStatus}
            updateMessage={updateMessage}
            onCheckUpdate={onCheckUpdate}
          />
        )}

        <button
          type="button"
          className="tb-btn tb-compact"
          title={compact ? t("title.expand") : t("title.micro")}
          aria-label={compact ? t("title.exitMicro") : t("title.enterMicro")}
          onClick={onToggleCompact}
        >
          {compact ? (
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
              <path
                fill="currentColor"
                d="M1 4V1h3v1H2v2H1zm7-3h3v3h-1V2H8V1zM1 8h1v2h2v1H1V8zm8 2V8h1v3H7v-1h2z"
              />
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
              <path
                fill="currentColor"
                d="M2 2h8v8H2V2zm1 1v6h6V3H3zM0 4h1v4H0V4zm11 0h1v4h-1V4zM4 0h4v1H4V0zm0 11h4v1H4v-1z"
              />
            </svg>
          )}
        </button>

        {!compact && (
          <>
            <button
              type="button"
              className="tb-btn"
              title={t("title.minimize")}
              aria-label={t("title.minimize")}
              onClick={() => {
                if (minimizeToTray) {
                  void hideMainWindowToTray();
                } else {
                  void win.minimize();
                }
              }}
            >
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
                <path fill="currentColor" d="M1 5h8v1H1z" />
              </svg>
            </button>
            <button
              type="button"
              className="tb-btn"
              title={maximized ? t("title.restore") : t("title.maximize")}
              aria-label={maximized ? t("title.restore") : t("title.maximize")}
              onClick={() => void win.toggleMaximize()}
            >
              {maximized ? (
                <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
                  <path
                    fill="currentColor"
                    d="M3 1h6v6H8V2H3V1zM1 3h6v6H1V3zm1 1v4h4V4H2z"
                  />
                </svg>
              ) : (
                <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
                  <path
                    fill="currentColor"
                    d="M1 1h8v8H1V1zm1 1v6h6V2H2z"
                  />
                </svg>
              )}
            </button>
          </>
        )}

        <button
          type="button"
          className="tb-btn tb-close"
          title={t("title.quit")}
          aria-label={t("title.quit")}
          onClick={() => void exit(0)}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
            <path
              fill="currentColor"
              d="M1.2 0.5l3.8 3.8L8.8.5l.7.7L5.7 5l3.8 3.8-.7.7L5 5.7 1.2 9.5l-.7-.7L4.3 5 .5 1.2z"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}

/** Prefetch version for App root (avoids unused import if inlined). */
export async function loadAppVersion(): Promise<string> {
  try {
    return await getVersion();
  } catch {
    return "";
  }
}
