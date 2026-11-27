import { MapPin, X } from "lucide-react";
import { RUBBING_LOCATIONS, type RubbingId } from "./rubbingData";
import "./rubbing-book.css";

export function RubbingSuggestion({ onStart, onSkip }: { onStart: () => void; onSkip: () => void }) {
  return <aside className="temple-rubbing-hud" aria-labelledby="temple-rubbing-suggestion">
    <div>
      <h2 id="temple-rubbing-suggestion">今天做什么</h2>
      <p>去钟楼，把铜钟上的云纹拓在纸上。</p>
    </div>
    <div className="temple-rubbing-choices">
      <button type="button" className="rubbing-book-primary" onClick={onStart}><MapPin size={16} />去拓印</button>
      <button type="button" className="rubbing-book-secondary" onClick={onSkip}>自由逛逛</button>
    </div>
  </aside>;
}

export function RubbingWayfinding({ id, arrived, onCancel }: { id: RubbingId; arrived: boolean; onCancel: () => void }) {
  const location = RUBBING_LOCATIONS[id];
  return <aside className="temple-rubbing-hud temple-rubbing-wayfinding" aria-label="拓印路线">
    <div role="status">
      <h2><MapPin size={16} aria-hidden="true" />{arrived ? `已到${location.name}` : `前往${location.name}`}</h2>
      <p>{arrived ? `点场景中的「拓印 · ${location.title}」。` : "走近后，点场景里的拓印按钮。"}</p>
    </div>
    <button type="button" className="rubbing-book-icon" aria-label="收起拓印路线" onClick={onCancel}><X size={18} /></button>
  </aside>;
}
