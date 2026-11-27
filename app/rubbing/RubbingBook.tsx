import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Download, ScrollText, X } from "lucide-react";
import { drawRubbingArtwork, drawRubbingPaper } from "./rubbingArt";
import { RUBBING_IDS, RUBBING_LOCATIONS, type RubbingAlbum, type RubbingId } from "./rubbingData";
import { createRubbingPostcard, saveRubbingPostcard } from "./rubbingPostcard";
import "./rubbing-book.css";

function PrintPreview({ id, size = 210 }: { id: RubbingId; size?: number }) {
  const preview = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = preview.current?.getContext("2d");
    if (!ctx) return;
    drawRubbingPaper(ctx, size, size);
    drawRubbingArtwork(ctx, id, size, size);
  }, [id, size]);
  return <canvas ref={preview} className="rubbing-book-print" width={size} height={size} role="img" aria-label={RUBBING_LOCATIONS[id].title} />;
}

function PostcardPreview({ album }: { album: RubbingAlbum }) {
  const preview = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = preview.current?.getContext("2d");
    if (!ctx) return;
    const poster = createRubbingPostcard(album);
    ctx.drawImage(poster, 0, 0, 432, 576);
  }, [album]);
  return <canvas ref={preview} className="rubbing-book-postcard" width={432} height={576} role="img" aria-label="集齐三张拓片的山门拓印明信片" />;
}

type Props = { album: RubbingAlbum; onVisit: (id: RubbingId) => void; onClose: () => void };

export default function RubbingBook({ album, onVisit, onClose }: Props) {
  const [selection, setSelection] = useState<RubbingId | "postcard" | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const panel = useRef<HTMLElement>(null);
  const obtained = RUBBING_IDS.filter(id => album.prints[id]).length;
  const complete = obtained === RUBBING_IDS.length;
  const title = selection === "postcard" ? "寺院游览明信片" : selection ? RUBBING_LOCATIONS[selection].title : "山门拓印";

  useEffect(() => {
    const focused = document.activeElement;
    panel.current?.focus({ preventScroll: true });
    return () => { if (focused instanceof HTMLElement && focused.isConnected) focused.focus({ preventScroll: true }); };
  }, []);

  function changePage(value: RubbingId | "postcard" | null) {
    setSelection(value);
    setNotice("");
    panel.current?.focus({ preventScroll: true });
  }

  function keyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      event.preventDefault();
      if (selection) changePage(null);
      else onClose();
    }
    if (event.key !== "Tab") return;
    const buttons = panel.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
    if (!buttons?.length) return;
    const first = buttons[0], last = buttons[buttons.length - 1];
    const focused = document.activeElement;
    if (event.shiftKey && (focused === first || focused === panel.current)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && focused === last) { event.preventDefault(); first.focus(); }
  }

  async function savePostcard() {
    if (saving) return;
    setSaving(true);
    try { await saveRubbingPostcard(album); setNotice("明信片已生成。"); }
    catch { setNotice("暂时无法保存明信片，请重试。"); }
    finally { setSaving(false); }
  }

  return createPortal(<div className="rubbing-book-overlay">
    <section className="rubbing-book" role="dialog" aria-modal="true" aria-labelledby="rubbing-book-title" ref={panel} tabIndex={-1} onKeyDown={keyDown}>
      <header className="rubbing-book-head">
        {selection && <button type="button" className="rubbing-book-icon" aria-label="返回拓印册" onClick={() => changePage(null)}><ArrowLeft size={19} /></button>}
        <div>
          <h2 id="rubbing-book-title">{title}</h2>
          {selection === null && <span>拓印册 · 已收录 {obtained}/{RUBBING_IDS.length}</span>}
          {selection && selection !== "postcard" && <span>{RUBBING_LOCATIONS[selection].name} · {album.prints[selection]}</span>}
        </div>
        <button type="button" className="rubbing-book-icon" aria-label="关闭拓印册" onClick={onClose}><X size={20} /></button>
      </header>

      {selection === "postcard" ? <div className="rubbing-book-detail">
        <PostcardPreview album={album} />
        <button type="button" className="rubbing-book-primary" disabled={saving} onClick={() => void savePostcard()}><Download size={17} />{saving ? "正在制作…" : "保存明信片"}</button>
        {notice && <p role="status">{notice}</p>}
      </div> : selection ? <div className="rubbing-book-detail">
        <PrintPreview id={selection} size={480} />
        <p>{RUBBING_LOCATIONS[selection].description}</p>
      </div> : <>
        <div className="rubbing-book-grid">
          {RUBBING_IDS.map(id => {
            const location = RUBBING_LOCATIONS[id];
            const stamp = album.prints[id];
            return <button type="button" key={id} className="rubbing-book-tile" onClick={() => stamp ? changePage(id) : onVisit(id)} aria-label={stamp ? `查看${location.title}` : `前往${location.name}拓印`}>
              <span className="rubbing-book-paper">
                {stamp ? <PrintPreview id={id} /> : <ScrollText size={27} strokeWidth={1.35} aria-hidden="true" />}
              </span>
              <strong>{location.title}</strong>
              <span>{stamp ? "已拓印" : `去${location.name}`}</span>
            </button>;
          })}
        </div>
        {complete
          ? <button type="button" className="rubbing-book-primary" onClick={() => changePage("postcard")}>预览明信片 <ArrowRight size={18} /></button>
          : <p className="rubbing-book-note">走到拓印台附近即可动手。集齐三张后可制作一张游览明信片。</p>}
      </>}
    </section>
  </div>, document.body);
}

