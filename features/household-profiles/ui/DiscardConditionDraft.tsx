'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import Button from '@/shared/ui/Button';

import { ConditionDraftIntent } from '../model/conditionDraftIntent';
import { updateConditionDraft } from '../model/updateConditionDraft';

type Props = { version: string };

export default function DiscardConditionDraft({ version }: Props) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [requesting, setRequesting] = useState(false);
  // 초안을 버린 뒤 마이페이지가 새로 그려질 때까지 버튼을 막아 둔다.
  const [refreshing, startRefresh] = useTransition();
  const pending = requesting || refreshing;
  const [message, setMessage] = useState('');
  const [requestId, setRequestId] = useState<string>();

  async function discard() {
    const id = requestId ?? crypto.randomUUID();
    setRequestId(id);
    setRequesting(true);
    try {
      const result = await updateConditionDraft(
        { intent: ConditionDraftIntent.DISCARD, version, requestId: id, step: 0 },
        new FormData(),
      );
      if (result.error !== null) {
        setMessage(result.error);
        if (result.conflict) router.refresh();
        return;
      }
      startRefresh(() => router.refresh());
    } catch {
      setMessage('초안을 버리지 못했어요. 다시 시도해 주세요.');
    } finally {
      setRequesting(false);
    }
  }

  return (
    <div className="text-sm">
      {confirm ? (
        <>
          <p className="text-hub-muted">
            작성 중인 초안을 버릴까요? 이미 적용한 조건은 계속 사용돼요.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              className="min-h-11 rounded-xl px-4 font-semibold"
              disabled={pending}
              onClick={() => setConfirm(false)}
            >
              취소
            </Button>
            <Button
              type="button"
              variant="reset"
              className="min-h-11"
              pending={pending}
              onClick={() => void discard()}
            >
              {pending ? '처리 중…' : '초안 버리기 확인'}
            </Button>
          </div>
        </>
      ) : (
        <Button type="button" variant="reset" className="min-h-11" onClick={() => setConfirm(true)}>
          초안 버리기
        </Button>
      )}
      {message && (
        <p role="alert" className="text-hub-danger">
          {message}
        </p>
      )}
    </div>
  );
}
