import { useCallback, useEffect, useRef, useState } from "react";
import { readRubbingAlbum, rubbingDay, rubbingStorageKey, saveRubbingAlbum, type RubbingAlbum, type RubbingId } from "./rubbingData";

type RubbingDialog = { kind: "book" } | { kind: "print"; id: RubbingId };
type RubbingTravel = { id: RubbingId; request: number; arrived: boolean };

export function useTempleRubbing(playerId: string) {
  const [album, setAlbum] = useState(() => readRubbingAlbum(playerId));
  const current = useRef(album);
  const [dialog, setDialog] = useState<RubbingDialog | null>(null);
  const [travel, setTravel] = useState<RubbingTravel | null>(null);
  const travelSequence = useRef(0);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== rubbingStorageKey(playerId)) return;
      const saved = readRubbingAlbum(playerId);
      current.current = saved;
      setAlbum(saved);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [playerId]);

  function save(print?: RubbingId) {
    const saved = readRubbingAlbum(playerId);
    const prints = { ...current.current.prints, ...saved.prints };
    if (print && !prints[print]) prints[print] = rubbingDay();
    const next: RubbingAlbum = { introduced: true, prints };
    current.current = next;
    setAlbum(next);
    saveRubbingAlbum(playerId, next);
  }

  function startTravel(id: RubbingId) {
    save();
    setDialog(null);
    setTravel({ id, request: ++travelSequence.current, arrived: false });
  }

  const arrive = useCallback((id: RubbingId) => {
    setTravel(active => active?.id === id && !active.arrived ? { ...active, arrived: true } : active);
  }, []);
  const cancelTravel = useCallback(() => setTravel(null), []);

  function openBook() {
    save();
    setTravel(null);
    setDialog({ kind: "book" });
  }

  function openPrint(id: RubbingId) {
    save();
    setTravel(null);
    setDialog({ kind: "print", id });
  }

  function collect(id: RubbingId) {
    save(id);
    setDialog({ kind: "book" });
  }

  return {
    album, dialog, travel, startTravel, arrive, openBook, openPrint, collect,
    dismissIntroduction: () => save(),
    cancelTravel,
    closeDialog: () => setDialog(null),
  };
}
