import { useCallback, useEffect, useRef, useState } from 'react';

export type CopyFeedbackStatus = 'idle' | 'copied' | 'error';

export function useCopyFeedback(resetDelayMs = 2000) {
  const [status, setStatus] = useState<CopyFeedbackStatus>('idle');
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const copyText = useCallback(
    async (text: string, onError?: () => void) => {
      clearTimer();
      let ok = false;
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          ok = true;
        } catch {
          ok = false;
        }
      }
      if (!ok && typeof document !== 'undefined' && typeof document.execCommand === 'function') {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.top = '-9999px';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        try {
          textarea.focus();
          textarea.select();
          ok = document.execCommand('copy') === true;
        } catch {
          ok = false;
        } finally {
          document.body.removeChild(textarea);
        }
      }
      if (ok) {
        setStatus('copied');
        if (typeof window !== 'undefined' && resetDelayMs > 0) {
          timerRef.current = window.setTimeout(() => {
            timerRef.current = null;
            setStatus('idle');
          }, resetDelayMs);
        }
        return true;
      }
      onError?.();
      setStatus('error');
      if (typeof window !== 'undefined' && resetDelayMs > 0) {
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setStatus('idle');
        }, resetDelayMs * 2);
      }
      return false;
    },
    [clearTimer, resetDelayMs],
  );

  return { copyText, status };
}

export function useCopyCommand(command: string, onError?: () => void) {
  const { copyText, status } = useCopyFeedback(2000);

  const copy = useCallback(() => copyText(command, onError), [command, copyText, onError]);

  return { copy, copyStatus: status };
}
