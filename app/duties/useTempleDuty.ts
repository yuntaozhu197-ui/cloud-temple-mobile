import { useCallback, useEffect, useRef, useState } from "react";
import { todayDuty, type DutyId } from "./dutyData";

export function useTempleDuty(playerId: string) {
  const key = `cloud-temple-duty:v1:${playerId}`;
  const [today, setToday] = useState(todayDuty);
  const [completedDay, setCompletedDay] = useState<number | null>(() => {
    try { return Number(localStorage.getItem(key)) || null; }
    catch { return null; }
  });
  const [boardOpen, setBoardOpen] = useState(false);
  const [activity, setActivity] = useState<typeof today | null>(null);
  const [travel, setTravel] = useState<{ id: DutyId; request: number; nearby: boolean } | null>(null);
  const request = useRef(0);

  useEffect(() => {
    function refreshDay() {
      const next = todayDuty();
      setToday(value => value.day === next.day ? value : next);
    }
    function sync(event: StorageEvent) {
      if (event.key === key) setCompletedDay(Number(event.newValue) || null);
    }
    const timer = window.setInterval(refreshDay, 15_000);
    document.addEventListener("visibilitychange", refreshDay);
    window.addEventListener("storage", sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshDay);
      window.removeEventListener("storage", sync);
    };
  }, [key]);

  const completed = completedDay === today.day;
  const activeTravel = completed || travel?.id !== today.id ? null : travel;
  const cancelTravel = useCallback(() => setTravel(null), []);
  const setNearby = useCallback((id: DutyId, nearby: boolean) => {
    setTravel(value => value?.id === id && value.nearby !== nearby ? { ...value, nearby } : value);
  }, []);

  function startTravel() {
    if (completed) return;
    setBoardOpen(false);
    setTravel({ id: today.id, request: ++request.current, nearby: false });
  }

  function startActivity(id: DutyId) {
    if (id !== activeTravel?.id) return;
    setActivity(today);
    cancelTravel();
  }

  function complete() {
    if (!activity) return false;
    try {
      const previous = Number(localStorage.getItem(key)) || 0;
      if (activity.day > previous) localStorage.setItem(key, String(activity.day));
    } catch { /* Keep the completion for this visit if storage is unavailable. */ }
    setCompletedDay(value => Math.max(value ?? 0, activity.day));
    setActivity(null);
    return true;
  }

  return { today, completed, boardOpen, setBoardOpen, activity, setActivity, travel: activeTravel, startTravel, cancelTravel, setNearby, startActivity, complete };
}
