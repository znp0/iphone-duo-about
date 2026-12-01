import { useEffect, useRef, useState } from 'react';

export const DEFAULT_QUIZ_SECONDS = 15;

export function QuizDuration({ seconds, onChange }: { seconds: number; onChange?: (seconds: number) => void }) {
  const [draft, setDraft] = useState(String(seconds));

  useEffect(() => setDraft(String(seconds)), [seconds]);

  if (!onChange) return <>{seconds}</>;

  return (
    <input
      className="quiz-duration"
      type="text"
      inputMode="numeric"
      maxLength={3}
      aria-label="Thời gian mỗi câu (giây)"
      title="Nhấp để đổi thời gian mỗi câu, từ 1 đến 999 giây"
      value={draft}
      style={{ width: `${Math.max(2, draft.length)}ch` }}
      onFocus={event => event.currentTarget.select()}
      onChange={event => setDraft(event.target.value)}
      onBlur={() => {
        const value = Number(draft.trim());
        const valid = Number.isInteger(value) && value >= 1 && value <= 999;
        setDraft(String(valid ? value : seconds));
        if (valid) onChange(value);
      }}
      onKeyDown={event => {
        if (event.key === 'Enter') {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
    />
  );
}

export function QuizTimer({ seconds, revealed, delay }: { seconds: number; revealed: boolean; delay: number }) {
  const fill = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (revealed) return;
    // Draw continuous progress without re-rendering React on every frame.
    // Elapsed time keeps the bar accurate after a busy frame or a hidden tab.
    const deadline = performance.now() + (seconds + delay) * 1000;
    let frame = 0;
    if (fill.current) fill.current.style.transform = 'scaleX(1)';
    const tick = (now: number) => {
      const remaining = deadline - now;
      const progress = Math.max(0, Math.min(1, remaining / (seconds * 1000)));
      if (fill.current) {
        fill.current.style.transform = `scaleX(${progress})`;
        fill.current.classList.toggle('is-ending', remaining > 0 && remaining <= 5000);
      }
      if (progress > 0) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      fill.current?.classList.remove('is-ending');
    };
  }, [seconds, revealed, delay]);

  return (
    <div className="quiz-timer" aria-hidden="true">
      <div className="quiz-timer-track"><span ref={fill} /></div>
    </div>
  );
}
