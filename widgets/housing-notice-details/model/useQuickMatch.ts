import { useState, useTransition } from 'react';

import { trackEvent } from '@/shared/lib/trackEvent';

import { answerQuickMatch } from './answerQuickMatch';
import type { QuickAnswers, QuickQuestion, QuickResult, QuickStep } from './quickMatch';

type Asked = { step: QuickStep; answers: QuickAnswers };

/** 공고 상세의 질문을 하나씩 넘긴다. `first`는 서버가 정한 첫 질문이고, 조건을 저장하면 비게 된다. */
export function useQuickMatch(slug: string, first: QuickStep | null) {
  // 답하기 시작한 뒤에는 서버가 첫 질문을 비워도 진행 중인 화면을 지킨다.
  const [begun, setBegun] = useState<QuickStep | null>(null);
  const [history, setHistory] = useState<Asked[]>([]);
  const [answers, setAnswers] = useState<QuickAnswers>({});
  const [result, setResult] = useState<QuickResult | null>(null);
  const [saved, setSaved] = useState(true);
  const [restarted, setRestarted] = useState(false);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const step = history.at(-1)?.step ?? begun ?? first;

  function request(next: QuickAnswers, onDone: (step: QuickStep | null) => void) {
    setError('');
    startTransition(async () => {
      const response = await answerQuickMatch({ slug, answers: next, restarted }).catch(() => ({
        error: '답을 확인하지 못했어요. 다시 시도해 주세요.',
      }));
      if ('error' in response) {
        setError(response.error);
        return;
      }
      if ('step' in response) {
        onDone(response.step);
        return;
      }
      setResult(response.result);
      setSaved(response.saved);
      onDone(null);
    });
  }

  function answer<Q extends QuickQuestion>(question: Q, value: NonNullable<QuickAnswers[Q]>) {
    if (pending) return;
    const next = { ...answers, [question]: value };
    request(next, (nextStep) => {
      trackEvent('quick_match_answer', { question });
      setBegun(begun ?? first);
      setAnswers(next);
      if (nextStep) setHistory([...history, { step: nextStep, answers: next }]);
    });
  }

  function back() {
    const previous = history.slice(0, -1);
    setHistory(previous);
    setAnswers(previous.at(-1)?.answers ?? {});
    setError('');
  }

  function restart() {
    setHistory([]);
    setAnswers({});
    setResult(null);
    setSaved(true);
    setRestarted(true);
    setError('');
  }

  /** 저장만 다시 한다. */
  function retrySave() {
    if (!pending) request(answers, () => {});
  }

  return {
    step,
    /** 지금 질문의 순서. 1부터 센다. */
    position: history.length + 1,
    result,
    saved,
    error,
    pending,
    answer,
    back,
    restart,
    retrySave,
  };
}
