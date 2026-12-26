import { UserRoundX } from 'lucide-react';
import Link from 'next/link';

import {
  WithdrawalIssue,
  withdrawalPath,
} from '@/features/account-withdrawals/lib/withdrawalPaths';

import { type AuthProvider, AuthProviderLabel } from '@/entities/accounts/model/types';

import Button from '@/shared/ui/Button';
import Card from '@/shared/ui/Card';

const createMessages = (provider: string) => ({
  [WithdrawalIssue.CANCELLED]: `${provider} 본인 확인을 취소했어요.`,
  [WithdrawalIssue.VERIFICATION_FAILED]: `${provider} 본인 확인에 실패했어요. 잠시 후 다시 시도해 주세요.`,
  [WithdrawalIssue.ACCOUNT_MISMATCH]: `현재 서비스에 로그인한 ${provider} 계정으로 다시 확인해 주세요.`,
  [WithdrawalIssue.EXPIRED]: `본인 확인 시간이 지났어요. ${provider}에서 다시 확인해 주세요.`,
  [WithdrawalIssue.REQUEST_FAILED]: '탈퇴 요청을 확인하지 못했어요. 다시 시도해 주세요.',
});

type WithdrawalViewProps = {
  provider: AuthProvider;
  available: boolean;
  verified: boolean;
  issue?: string;
};

export default function WithdrawalView({
  provider,
  available,
  verified,
  issue,
}: WithdrawalViewProps) {
  const providerLabel = AuthProviderLabel[provider];
  const messages = createMessages(providerLabel);
  const message =
    issue && Object.hasOwn(messages, issue) ? messages[issue as keyof typeof messages] : null;

  return (
    <main className="hub-page">
      <div className="hub-container hub-page-content">
        <Card as="section" className="hub-card hub-card-body mx-auto max-w-xl">
          <span className="bg-hub-canvas text-hub-muted grid size-12 place-items-center rounded-2xl">
            <UserRoundX aria-hidden="true" className="size-6" />
          </span>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight">회원 탈퇴</h1>
          <p className="text-hub-muted mt-3 leading-relaxed">
            탈퇴하면 서비스 계정, 표시 이름, 가구 프로필이 삭제되고 모든 기기에서 서비스 이용이
            종료돼요. <strong className="text-hub-ink">삭제한 정보는 복구할 수 없어요.</strong>{' '}
            {providerLabel} 계정은 계속 이용할 수 있어요.
          </p>
          {message && (
            <p role="status" className="bg-hub-canvas mt-4 rounded-xl px-4 py-3 text-sm">
              {message}
            </p>
          )}
          {!available && (
            <p role="status" className="bg-hub-canvas mt-4 rounded-xl px-4 py-3 text-sm">
              현재 회원 탈퇴를 요청할 수 없어요. 잠시 후 다시 확인해 주세요.
            </p>
          )}
          {available && verified && (
            <form method="post" action={`${withdrawalPath}/confirm`} className="mt-6 space-y-3">
              <p className="text-sm font-semibold">{providerLabel} 계정 확인을 마쳤어요.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  type="submit"
                  name="intent"
                  value="confirm"
                  className="bg-hub-danger hover:bg-hub-danger-hover min-h-13 cursor-pointer rounded-[0.875rem] px-4 font-bold text-white"
                >
                  회원 탈퇴 확정
                </Button>
                <Button
                  type="submit"
                  name="intent"
                  value="cancel"
                  variant="secondary"
                  className="min-h-13 cursor-pointer rounded-[0.875rem] px-4 font-semibold"
                >
                  취소
                </Button>
              </div>
            </form>
          )}
          {available && !verified && (
            <form method="post" action={`${withdrawalPath}/verify`} className="mt-6">
              <Button
                type="submit"
                variant="primary"
                className="min-h-13 w-full cursor-pointer rounded-[0.875rem] px-4"
              >
                {providerLabel} 계정 확인
              </Button>
            </form>
          )}
          {!verified && (
            <Link
              href="/my-page"
              className="text-hub-muted hover:text-hub-ink mt-2 flex min-h-11 items-center justify-center text-[0.9375rem] font-semibold"
            >
              마이페이지로 돌아가기
            </Link>
          )}
        </Card>
      </div>
    </main>
  );
}
