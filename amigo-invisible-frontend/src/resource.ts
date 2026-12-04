import { useEffect, useState } from 'react';

export const errorText = (error: unknown) => error instanceof Error ? error.message : 'Ocurrió un error.';

export function useResource<T>(key: string, load: () => Promise<T>) {
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>();
  useEffect(() => {
    let active = true;
    load().then(
      (data) => { if (active) setResult({ key, data }); },
      (error: unknown) => { if (active) setResult({ key, error: errorText(error) }); },
    );
    return () => { active = false; };
  }, [key, load]);
  return result?.key === key ? result : undefined;
}

export function useCalendarClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}
