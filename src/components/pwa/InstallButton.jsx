"use client";

import { useEffect, useState } from "react";
import styles from "./InstallButton.module.css";

// Bouton « Installer l'app » : invite native sur Android/Chrome/Edge, consignes sur iPhone/iPad.
export default function InstallButton() {
  const [promptEvent, setPromptEvent] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    if (standalone) { setInstalled(true); return; }
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

    const onPrompt = (e) => { e.preventDefault(); setPromptEvent(e); };
    const onInstalled = () => { setInstalled(true); setPromptEvent(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || (!promptEvent && !ios)) return null;

  const install = async () => {
    if (promptEvent) {
      promptEvent.prompt();
      await promptEvent.userChoice.catch(() => {});
      setPromptEvent(null);
    } else {
      setShowHelp((v) => !v);
    }
  };

  return (
    <div className={styles.wrap}>
      <button type="button" className={styles.btn} onClick={install}>
        <span aria-hidden="true">⬇</span> Installer l’app
      </button>
      {showHelp && (
        <p className={styles.help} role="status">
          Touchez <strong>Partager</strong> puis <strong>Sur l’écran d’accueil</strong> pour installer Kapci.
        </p>
      )}
    </div>
  );
}
