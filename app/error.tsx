'use client';

import LoadError from '@/shared/ui/LoadError';

type Props = { retry: () => void };

export default function Error({ retry }: Props) {
  return (
    <main className="hub-page">
      <div className="hub-container hub-page-content">
        <LoadError
          message="화면을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요."
          onRetry={retry}
        />
      </div>
    </main>
  );
}
