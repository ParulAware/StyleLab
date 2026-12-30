"use client";
import { Download, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { lookbookCover, PAPERS, type Paper } from "@/lib/lookbook";
import type { Garment, Look } from "@/lib/types";
import { BlobImage, Chips, Dialog } from "./ui";

export function LookbookDialog({ look, items, onClose }: { look: Look; items: Garment[]; onClose(): void }) {
  const [paper, setPaper] = useState<Paper>("Pearl");
  const [cover, setCover] = useState<Blob>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    setFailed(false);
    lookbookCover(look, items, paper).then((b) => { if (current) setCover(b); }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [look.id, paper]);

  const file = cover && new File([cover], `${look.name.replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "look"}.png`, { type: "image/png" });
  const canShare = file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
  function download() {
    const a = document.createElement("a"), url = URL.createObjectURL(file!);
    a.href = url; a.download = file!.name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  return (
    <Dialog title="Lookbook cover" onClose={onClose}>
      <div className="detail lookbook">
        <div className="lookbook-cover" aria-busy={!cover}>{cover ? <BlobImage blob={cover} alt={`Magazine cover for ${look.name}`} /> : <p>{failed ? "The cover couldn't be made. Try again." : "Setting the cover…"}</p>}</div>
        <div className="stack">
          <p>Your look as a magazine cover, ready to save or post.</p>
          <div><h3>Paper</h3><Chips label="Paper" options={Object.keys(PAPERS) as Paper[]} value={paper} onChange={setPaper} /></div>
          <div className="row">
            <button className="btn primary" disabled={!file} onClick={download}><Download size={17} aria-hidden /> Download</button>
            {canShare && <button className="btn" onClick={() => navigator.share({ files: [file], title: look.name }).catch(() => {})}><Share2 size={17} aria-hidden /> Share</button>}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
