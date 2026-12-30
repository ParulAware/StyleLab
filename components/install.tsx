"use client";
import { Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { Dialog } from "./ui";

interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
declare global { interface Window { installEvent?: InstallEvent } }

const isInstalled = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

/** Saves pages for offline use. Only in the published version, so edits show up straight away while developing. */
export function OfflineSupport() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    // An installed closet shouldn't be cleared when the device runs low on space.
    if (isInstalled()) navigator.storage?.persist?.().catch(() => {});
  }, []);
  return null;
}

export function InstallButton({ className = "btn", label = "Get the app" }: { className?: string; label?: string }) {
  const [show, setShow] = useState(false);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    setShow(!isInstalled());
    const done = () => { window.installEvent = undefined; setShow(false); setHelp(false); };
    addEventListener("appinstalled", done);
    return () => removeEventListener("appinstalled", done);
  }, []);
  if (!show) return null;

  async function install() {
    const event = window.installEvent;
    if (!event) return setHelp(true);
    window.installEvent = undefined; // a browser lets each one be used once
    await event.prompt();
  }
  const ua = navigator.userAgent, apple = /iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  return (
    <>
      <button className={className} onClick={install}><Smartphone size={18} strokeWidth={1.6} aria-hidden /> {label}</button>
      {help && (
        <Dialog size="small" title="Get the app" onClose={() => setHelp(false)}>
          <p>StyleLab gets its own icon and opens full screen. There&apos;s no app store and nothing to pay.</p>
          <ol className="steps">
            {apple ? <><li>Open this page in Safari.</li><li>Tap the Share button, then <strong>Add to Home Screen</strong>.</li><li>Tap <strong>Add</strong>.</li></>
              : /Android/.test(ua) ? <><li>Open this page in Chrome.</li><li>Tap the three dots at the top right, then <strong>Add to Home screen</strong> or <strong>Install app</strong>.</li><li>Tap <strong>Install</strong>.</li></>
              : <><li>Open this page in Chrome or Edge.</li><li>Click the install icon at the right end of the address bar.</li><li>Click <strong>Install</strong>.</li></>}
          </ol>
          <button className="btn primary" onClick={() => setHelp(false)}>Close</button>
        </Dialog>
      )}
    </>
  );
}
