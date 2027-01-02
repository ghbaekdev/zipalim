'use client';

import { ChevronLeft } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useRef, useState, useTransition } from 'react';

import type { HouseholdProfile } from '@/entities/household-profiles/model/types';

import { loginPath } from '@/shared/lib/auth/loginPath';
import Button from '@/shared/ui/Button';
import FieldSet from '@/shared/ui/FieldSet';

import {
  type ConditionDraft,
  conditionGroupsFor,
  conditionQuestions,
  ConditionStep,
  conditionSteps,
  mergeConditionProfile,
  resumeConditionStep,
  reviewStep,
} from '../lib/conditionDraft';
import { remainingRentalsText } from '../lib/remainingRentalsText';
import { ConditionDraftIntent } from '../model/conditionDraftIntent';
import {
  setConditionFlowLeaving,
  trackConditionsComplete,
  trackConditionStepDone,
  trackConditionStepView,
} from '../model/conditionFlowTracking';
import { updateConditionDraft } from '../model/updateConditionDraft';
import ConditionAnswers from './ConditionAnswers';
import ConditionQuestionFields from './ConditionQuestionFields';
import ConditionReview, { ExcludedConditions } from './ConditionReview';
import ConditionStepPanel, { type StepDirection } from './ConditionStepPanel';

type Props = {
  applied: HouseholdProfile | null;
  initialDraft: ConditionDraft | null;
  initialVersion: string | null;
  /** 지금까지 답으로 남은 임대 공고 수. 답이 없거나 세지 못했으면 null */
  initialRemaining: number | null;
  item?: number;
  /** 첫 화면에서 뒤로 가기를 누르면 돌아갈 주소와 그 이름 */
  exitPath: string;
  exitLabel: string;
  afterSave: string;
  editPath: string;
  /** 조건 입력을 시작한 화면. 이벤트 기록에만 쓴다. */
  origin: string;
  /** 로그인하지 않았으면 답을 계정 대신 이 브라우저에 담는다. */
  guest?: boolean;
};

type Result = Awaited<ReturnType<typeof updateConditionDraft>>;

const reviewTitle = '적용할 조건을 확인해 주세요';
const residenceSteps: number[] = [ConditionStep.RESIDENCE, ConditionStep.PARTNER_RESIDENCE];
/** 주택 공고와 맞춤 혜택이 함께 읽는 질문 */
const sharedSteps: number[] = [
  ConditionStep.MARRIAGE,
  ConditionStep.MARRIAGE_DATE,
  ConditionStep.INCOME,
  ...residenceSteps,
];

export default function HouseholdProfileForm({
  applied,
  initialDraft,
  initialVersion,
  initialRemaining,
  item,
  exitPath,
  exitLabel,
  afterSave,
  editPath,
  origin,
  guest = false,
}: Props) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [draft, setDraft] = useState(initialDraft);
  const [version, setVersion] = useState(initialVersion);
  const [remaining, setRemaining] = useState(initialRemaining);
  const merged = mergeConditionProfile(applied, draft?.patch ?? {});
  const profile = item === undefined ? merged.profile : applied;
  const [requestedStep, setStep] = useState(
    () => item ?? resumeConditionStep(initialDraft?.nextStep ?? 0, profile),
  );
  const groups = conditionGroupsFor(profile);
  // 답이 바뀌어 숨은 묶음을 가리키면 이어 갈 다음 묶음(없으면 확인 단계)을 연다.
  const step =
    item !== undefined ||
    requestedStep === reviewStep ||
    groups.some(({ steps }) => steps[0] === requestedStep)
      ? requestedStep
      : resumeConditionStep(requestedStep, profile);
  const groupIndex = groups.findIndex(({ steps }) => steps[0] === step);
  const group = groups[groupIndex];
  const questions: readonly number[] = item !== undefined ? [item] : (group?.steps ?? []);
  const visibleQuestions = questions.filter((question) =>
    conditionSteps(profile).includes(question),
  );
  const [direction, setDirection] = useState<StepDirection>(0);
  const [editingReview, setEditingReview] = useState(false);
  const [state, setState] = useState<Result | null>(null);
  const [pendingIntent, setPendingIntent] = useState<ConditionDraftIntent | null>(null);
  // 저장한 뒤 다음 화면이 열릴 때까지 폼을 막아 두 번 저장하지 않게 한다.
  const [navigating, startNavigation] = useTransition();
  const pending = pendingIntent !== null || navigating;
  const [reviewFrom, setReviewFrom] = useState<number>();
  const [preview, setPreview] = useState<
    NonNullable<Extract<Result, { error: null }>['preview']> & {
      draft: ConditionDraft | null;
      form: FormData;
    }
  >();
  const formRef = useRef<HTMLFormElement>(null);
  const retry = useRef<{ id: string; payload: string } | null>(null);

  // 한 항목만 고치거나 확인 단계에서 되돌아가 고치는 것은 단계 진행으로 세지 않는다.
  const trackedStep =
    item !== undefined || editingReview ? null : step === reviewStep ? 'review' : group?.key;
  useEffect(() => {
    if (trackedStep) trackConditionStepView({ origin, guest }, trackedStep);
  }, [trackedStep, origin, guest]);

  function move(next: number, towards: StepDirection) {
    setState(null);
    setDirection(towards);
    setStep(next);
  }

  async function run(intent: ConditionDraftIntent) {
    if (!formRef.current || pending) return;
    if (
      intent === ConditionDraftIntent.NEXT ||
      intent === ConditionDraftIntent.REVIEW ||
      intent === ConditionDraftIntent.PREVIEW_ITEM
    ) {
      const invalid = formRef.current.querySelector<HTMLInputElement>('input:invalid');
      if (invalid) {
        invalid.reportValidity();
        return;
      }
    }

    const form =
      intent === ConditionDraftIntent.APPLY_ITEM && preview
        ? preview.form
        : new FormData(formRef.current);
    const payload = JSON.stringify([intent, step, [...form]]);
    const requestId = retry.current?.payload === payload ? retry.current.id : crypto.randomUUID();
    retry.current = { id: requestId, payload };

    const finishing =
      intent === ConditionDraftIntent.APPLY || intent === ConditionDraftIntent.DISCARD;
    let finished = false;
    if (finishing) setConditionFlowLeaving(true);
    setPendingIntent(intent);
    try {
      const result = await updateConditionDraft({ intent, version, requestId, step, guest }, form);
      setState(result);
      if (result.error !== null) return;
      retry.current = null;
      finished = finishing;
      if (trackedStep) trackConditionStepDone({ origin, guest }, trackedStep, intent);
      if (intent === ConditionDraftIntent.APPLY) trackConditionsComplete({ origin, guest });
      if (
        intent === ConditionDraftIntent.APPLY ||
        intent === ConditionDraftIntent.APPLY_ITEM ||
        intent === ConditionDraftIntent.DISCARD
      ) {
        startNavigation(() => router.push(afterSave));
        return;
      }
      if (intent === ConditionDraftIntent.PREVIEW_ITEM && result.preview) {
        setPreview({ ...result.preview, draft: result.draft, form });
        return;
      }
      if (result.version) setVersion(result.version);
      setDraft(result.draft ?? null);
      setRemaining(result.remaining ?? null);
      if (intent === ConditionDraftIntent.REVIEW) setReviewFrom(step);
      setEditingReview(false);
      const next =
        intent === ConditionDraftIntent.REVIEW ? reviewStep : (result.draft?.nextStep ?? 0);
      setDirection(1);
      setStep(next);
    } catch {
      setState({ error: '조건을 저장하지 못했어요. 다시 시도해 주세요.' });
    } finally {
      if (finishing && !finished) setConditionFlowLeaving(false);
      setPendingIntent(null);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(
      item !== undefined
        ? preview
          ? ConditionDraftIntent.APPLY_ITEM
          : ConditionDraftIntent.PREVIEW_ITEM
        : step === reviewStep
          ? hasChanges
            ? ConditionDraftIntent.APPLY
            : // 바꾼 답이 없으면 적용할 것이 없다. 남은 초안만 지우고 돌아간다.
              ConditionDraftIntent.DISCARD
          : editingReview
            ? ConditionDraftIntent.REVIEW
            : ConditionDraftIntent.NEXT,
    );
  }

  const hasChanges = Object.keys(draft?.patch ?? {}).length > 0;
  /** 제출 버튼(다음·확인·적용)이 보낸 요청을 기다리거나 저장 후 이동 중인지 */
  const submitting =
    navigating ||
    (pendingIntent !== null &&
      pendingIntent !== ConditionDraftIntent.SKIP &&
      pendingIntent !== ConditionDraftIntent.REVIEW);
  const showStepActions = item === undefined && step !== reviewStep && !editingReview;
  const toHousing = !afterSave.startsWith('/my-page');
  const stepCount = groups.length + 1;
  const position = step === reviewStep ? stepCount : groupIndex + 1;
  const canGoBack = item === undefined && (step === reviewStep || groupIndex > 0 || editingReview);
  const fields = (
    <>
      {visibleQuestions.some((question) => sharedSteps.includes(question)) && (
        <p className="text-hub-muted px-1 text-[0.9375rem]">
          이 답변은 맞춤 혜택과 주택 공고에서 함께 사용돼요.
          {visibleQuestions.some((question) => residenceSteps.includes(question)) &&
            ' 실제 거주지는 공고의 자격이나 우선순위에 필요할 때 사용돼요.'}
        </p>
      )}
      <ConditionQuestionFields profile={profile} questions={questions} />
    </>
  );
  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-1 flex-col gap-6">
      <MotionConfig
        transition={reducedMotion ? { duration: 0 } : { duration: 0.25, ease: 'easeOut' }}
      >
        <FieldSet
          disabled={pending || Boolean(state?.conflict || state?.signedOut)}
          // fieldset은 안쪽 높이를 늘리지 못해 하단 버튼이 떠 버린다. 배치는 form에 맡긴다.
          className="contents"
        >
          <header className="bg-hub-canvas sticky top-0 z-10 -mx-4">
            <div className="flex h-14 items-center justify-between gap-2 px-2">
              {canGoBack ? (
                <Button
                  type="button"
                  variant="reset"
                  aria-label={editingReview ? '입력 내용 확인으로' : '이전 단계'}
                  className="text-hub-ink grid min-w-11 place-items-center rounded-full hover:no-underline"
                  onClick={() => {
                    const previous =
                      step === reviewStep
                        ? groups.some(({ steps }) => steps[0] === reviewFrom)
                          ? (reviewFrom ?? 0)
                          : (groups.at(-1)?.steps[0] ?? 0)
                        : (groups[groupIndex - 1]?.steps[0] ?? 0);
                    if (editingReview) move(reviewStep, 1);
                    else move(previous, -1);
                    setEditingReview(false);
                  }}
                >
                  <ChevronLeft aria-hidden="true" className="size-6" />
                </Button>
              ) : (
                <Link
                  href={exitPath}
                  aria-label={exitLabel}
                  className="text-hub-ink hover:bg-hub-filter-hover focus-visible:outline-ring grid size-11 place-items-center rounded-full focus-visible:outline-2"
                >
                  <ChevronLeft aria-hidden="true" className="size-6" />
                </Link>
              )}
              {showStepActions && (
                <Button
                  type="button"
                  variant="reset"
                  className="enabled:hover:bg-hub-filter-hover rounded-full px-3 text-[0.9375rem] hover:no-underline"
                  pending={pendingIntent === ConditionDraftIntent.REVIEW}
                  onClick={() => void run(ConditionDraftIntent.REVIEW)}
                >
                  입력한 조건 확인
                </Button>
              )}
            </div>
            {item === undefined && (
              <div
                role="progressbar"
                aria-label="내 조건 입력 진행률"
                aria-valuemin={0}
                aria-valuenow={position}
                aria-valuemax={stepCount}
                className="bg-hub-line h-1"
              >
                <motion.div
                  className="bg-primary h-full rounded-r-full"
                  initial={false}
                  animate={{ width: `${(100 * position) / stepCount}%` }}
                />
              </div>
            )}
          </header>
          <div className="relative -mx-1 overflow-x-clip px-1 pt-2">
            {item === undefined ? (
              <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                <ConditionStepPanel
                  key={step}
                  direction={direction}
                  eyebrow={`${position} / ${stepCount}`}
                  title={step === reviewStep ? reviewTitle : (group?.title ?? '')}
                >
                  {step === ConditionStep.REGION && (
                    <p className="text-hub-muted px-1 text-[0.9375rem]">
                      지역 하나만 골라도 적용할 수 있어요.{' '}
                      {guest
                        ? '로그인 전에는 답변을 이 브라우저에만 담아 둬요.'
                        : '다음을 누르면 계정에 초안이 저장돼요.'}
                    </p>
                  )}
                  {step === reviewStep ? (
                    <ConditionReview
                      profile={merged.profile}
                      patch={draft?.patch}
                      excluded={merged.excluded}
                      hasApplied={Boolean(applied)}
                      onEdit={(next) => {
                        setEditingReview(true);
                        move(next, -1);
                      }}
                    />
                  ) : (
                    fields
                  )}
                </ConditionStepPanel>
              </AnimatePresence>
            ) : (
              <>
                <ConditionStepPanel
                  direction={0}
                  title={conditionQuestions[item].title}
                  hidden={Boolean(preview)}
                >
                  {fields}
                </ConditionStepPanel>
                {preview && (
                  <ConditionStepPanel direction={1} title={reviewTitle}>
                    <div className="hub-card px-5 py-3 sm:px-7">
                      <ConditionAnswers
                        profile={preview.profile}
                        steps={[item]}
                        changes={preview.change}
                      />
                    </div>
                    <ExcludedConditions labels={preview.excluded} />
                    {preview.draft && (
                      <div className="hub-card grid gap-2 p-5 sm:px-7">
                        <h2 className="font-semibold">이어서 작성할 초안</h2>
                        <ConditionAnswers
                          profile={preview.draft.patch}
                          steps={[...conditionQuestions.keys()]}
                          changes={preview.draft.patch}
                        />
                        {!Object.keys(preview.draft.patch).length && (
                          <p className="text-hub-muted text-sm">초안 진행 위치가 저장돼요.</p>
                        )}
                      </div>
                    )}
                  </ConditionStepPanel>
                )}
              </>
            )}
          </div>
          {state?.error && (
            <p role="alert" className="text-hub-danger px-1 text-sm">
              {state.error}
            </p>
          )}
          <div className="sticky bottom-0 z-10 -mx-4 mt-auto grid gap-2 rounded-t-[1.25rem] bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-1px_0_var(--color-hub-line)] md:bottom-4 md:mx-0 md:mb-4 md:rounded-3xl md:px-8 md:pt-4 md:pb-4 md:shadow-[0_0_0_1rem_var(--color-hub-canvas)]">
            {item === undefined && (
              // 수가 나중에 들어와도 버튼이 밀리지 않게 한 줄을 비워 둔다.
              <p
                role="status"
                className="text-hub-muted min-h-5 px-1 text-sm tabular-nums md:text-right"
              >
                {remainingRentalsText(remaining, merged.profile.desired_regions.length > 0)}
              </p>
            )}
            {preview && (
              <Button
                type="button"
                variant="secondary"
                className="min-h-12 cursor-pointer rounded-[0.875rem] px-3 font-semibold"
                onClick={() => setPreview(undefined)}
              >
                다시 편집
              </Button>
            )}
            <div className="flex items-center gap-2 md:justify-end">
              {showStepActions && (
                <Button
                  type="button"
                  variant="secondary"
                  className="min-h-13 shrink-0 rounded-[0.875rem] px-5 font-semibold enabled:cursor-pointer"
                  pending={pendingIntent === ConditionDraftIntent.SKIP}
                  onClick={() => void run(ConditionDraftIntent.SKIP)}
                >
                  나중에
                </Button>
              )}
              <Button
                type="submit"
                variant="primary"
                className="min-h-13 w-full rounded-[0.875rem] px-6 enabled:cursor-pointer md:w-auto md:min-w-48"
                disabled={step === reviewStep && !hasChanges && !applied}
                pending={submitting}
              >
                {submitting
                  ? '저장 중…'
                  : preview
                    ? '변경사항 적용'
                    : item !== undefined
                      ? '변경사항 확인'
                      : step === reviewStep
                        ? !hasChanges && applied
                          ? toHousing
                            ? '변경 없이 공고로 돌아가기'
                            : '변경 없이 마이페이지로'
                          : toHousing
                            ? '저장하고 맞춤 공고 보기'
                            : '저장하고 마이페이지로'
                        : editingReview
                          ? '수정 내용 확인'
                          : '다음'}
              </Button>
            </div>
            {pending && (
              <p role="status" className="sr-only">
                조건 저장 중
              </p>
            )}
          </div>
        </FieldSet>
      </MotionConfig>
      {state?.conflict && (
        <Button
          type="button"
          variant="secondary"
          className="mb-4 flex min-h-12 items-center justify-center rounded-[0.875rem] bg-white font-semibold"
          onClick={() => router.refresh()}
        >
          최신 조건 열기
        </Button>
      )}
      {state?.signedOut && (
        <Button
          asChild
          variant="secondary"
          className="mb-4 flex min-h-12 items-center justify-center rounded-[0.875rem] bg-white font-semibold"
        >
          <Link href={loginPath(editPath)}>다시 로그인</Link>
        </Button>
      )}
    </form>
  );
}
