import { useEffect, useRef, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Check, Droplets, Fish, Leaf, MapPin, X } from "lucide-react";
import { TEMPLE_DUTIES, type DutyId } from "./dutyData";

const icons = { sweep: Leaf, water: Droplets, feed: Fish };

export function DutyBoard({ id, completed, onGo, onClose }: {
  id: DutyId; completed: boolean; onGo: () => void; onClose: () => void;
}) {
  const duty = TEMPLE_DUTIES[id];
  const Icon = icons[id];
  const closeButton = useRef<HTMLButtonElement>(null);
  const goButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { (goButton.current ?? closeButton.current)?.focus({ preventScroll: true }); }, []);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
    if (event.key !== "Tab") return;
    const next = document.activeElement === closeButton.current ? goButton.current : closeButton.current;
    event.preventDefault();
    (next ?? closeButton.current)?.focus();
  }

  return createPortal(<div className="rubbing-book-overlay">
    <section className="rubbing-book" role="dialog" aria-modal="true" aria-labelledby="temple-duty-title" onKeyDown={onKeyDown}>
      <header className="rubbing-book-head">
        <div>
          <h2 id="temple-duty-title">寺里小当值</h2>
          <span>每日北京时间零点换一件小事</span>
        </div>
        <button ref={closeButton} className="rubbing-book-icon" aria-label="关闭当值簿" onClick={onClose}><X size={19} /></button>
      </header>
      <div className="rubbing-book-tile">
        <Icon size={30} strokeWidth={1.5} aria-hidden="true" />
        <strong>{duty.title} · {duty.place}</strong>
        <span>{duty.instruction}</span>
      </div>
      {completed
        ? <p className="rubbing-book-note" role="status"><Check size={16} aria-hidden="true" /> 今日当值已完成</p>
        : <button ref={goButton} className="rubbing-book-primary" onClick={onGo}><MapPin size={17} />前往{duty.place}</button>}
    </section>
  </div>, document.body);
}

export function DutyWayfinding({ id, nearby, onGo, onCancel }: {
  id: DutyId; nearby: boolean; onGo: () => void; onCancel: () => void;
}) {
  const duty = TEMPLE_DUTIES[id];
  return <aside className="temple-rubbing-hud temple-rubbing-wayfinding" aria-label="当值路线">
    <div>
      <div role="status">
        <h2><MapPin size={16} aria-hidden="true" />{nearby ? `已到${duty.place}` : `前往${duty.place}`}</h2>
        <p>{nearby ? `点场景中的「当值 · ${duty.title}」。` : "走近后，点场景里的当值按钮。"}</p>
      </div>
      {!nearby && <div className="temple-rubbing-choices"><button type="button" className="rubbing-book-secondary" onClick={onGo}>带我去</button></div>}
    </div>
    <button type="button" className="rubbing-book-icon" aria-label="收起当值路线" onClick={onCancel}><X size={18} /></button>
  </aside>;
}
