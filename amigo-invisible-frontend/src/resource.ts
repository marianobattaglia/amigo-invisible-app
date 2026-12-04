import { useEffect, useRef, useState } from 'react';

export const errorText = (error: unknown) => error instanceof Error ? error.message : 'Ocurrió un error.';

export function useResource<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: T; error?: string; slow?: boolean }>();
  const requestKey = JSON.stringify([key, attempt]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => setResult({ key: requestKey, slow: true }), 1000);
    load(controller.signal).then(
      (data) => { if (!controller.signal.aborted) setResult({ key: requestKey, data }); },
      (error: unknown) => { if (!controller.signal.aborted) setResult({ key: requestKey, error: errorText(error) }); },
    ).finally(() => window.clearTimeout(timer));
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [requestKey, load]);
  return {
    ...(result?.key === requestKey ? result : undefined),
    retry: () => setAttempt((value) => value + 1),
  };
}

export function useOperationSignal() {
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  return () => {
    controller.current?.abort();
    controller.current = new AbortController();
    return controller.current.signal;
  };
}

export function useSlowOperation(pending: boolean) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => setSlow(true), 1000);
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [pending]);
  return pending && slow;
}

export function useCalendarClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}
