import { Check, CircleHelp, Clock, X } from 'lucide-react';

import { TrackVerdict } from '@/entities/housing-notices/lib/assessSupplyTracks';
import { formatManwon } from '@/entities/housing-notices/lib/formatHousingFacts';
import type { HousingDocument } from '@/entities/housing-notices/lib/housingDocuments';
import type { HousingTenure } from '@/entities/housing-notices/model/housingDetail';

import { cn } from '@/shared/lib/cn';

import { homeUnit } from '../lib/noticeFigures';
import { trackPeriodText } from '../lib/trackSchedule';
import { noLimitText, trackLine, trackNeeds } from '../lib/trackTexts';
import type { TrackMatch } from '../lib/trackTexts';
import FoldedSection from './FoldedSection';
import HousingSourceLink from './HousingSourceLink';
import MatchRow from './MatchRow';
import TrackPicker from './TrackPicker';

type Props = {
  tracks: TrackMatch[];
  tenure: HousingTenure | undefined;
  documents: HousingDocument[];
};

const blue = 'text-hub-blue-ink';
const muted = 'text-hub-muted';
const marks = {
  [TrackVerdict.FITS]: { Icon: Check, className: blue },
  [TrackVerdict.CHECK]: { Icon: CircleHelp, className: muted },
  [TrackVerdict.BLOCKED]: { Icon: X, className: 'text-hub-urgent-ink' },
  [TrackVerdict.CLOSED]: { Icon: Clock, className: muted },
  [TrackVerdict.OTHER]: { Icon: CircleHelp, className: muted },
};

/** 공급 유형마다 그 유형의 기준으로 비교한 결과. 내 가구가 해당하지 않는 유형은 접는다. */
export default function TrackMatchCard({ tracks, tenure, documents }: Props) {
  const mine = tracks.filter(({ verdict }) => verdict !== TrackVerdict.OTHER);
  const others = tracks.filter(({ verdict }) => verdict === TrackVerdict.OTHER);
  return (
    <div className="mb-3">
      {mine.length > 0 && (
        <TrackPicker
          // 조건을 고치고 돌아오면 첫 유형부터 다시 보여준다.
          key={mine.map(({ track, verdict }) => `${track.name}:${verdict}`).join()}
          options={mine.map((match) => ({
            name: match.track.name,
            label: <TrackLabel match={match} tenure={tenure} />,
            panel: <TrackPanel match={match} documents={documents} />,
          }))}
        />
      )}
      {others.length > 0 && (
        <div className="mt-3">
          <FoldedSection title={`다른 유형 ${others.length}가지`}>
            <ul className="space-y-3 text-sm leading-relaxed">
              {others.map(({ track }, index) => (
                <li key={index}>
                  <p className="font-bold">{track.name}</p>
                  <TrackMeta track={track} tenure={tenure} />
                  {trackNeeds(track).map((need, needIndex) => (
                    <p key={needIndex}>{need}</p>
                  ))}
                </li>
              ))}
            </ul>
          </FoldedSection>
        </div>
      )}
    </div>
  );
}

function TrackMeta({ track, tenure }: Pick<TrackMatch, 'track'> & Pick<Props, 'tenure'>) {
  const units =
    track.units === null ? null : `${track.units.toLocaleString('ko-KR')}${homeUnit(tenure)}`;
  const text = [trackPeriodText(track), units].filter(Boolean).join(' · ');
  return (
    text && <span className="text-hub-muted block text-[0.8125rem] leading-normal">{text}</span>
  );
}

function TrackLabel({ match, tenure }: { match: TrackMatch } & Pick<Props, 'tenure'>) {
  const { Icon, className } = marks[match.verdict];
  return (
    <>
      <span className="block text-[0.9375rem] leading-normal font-bold">{match.track.name}</span>
      <TrackMeta track={match.track} tenure={tenure} />
      <span className={cn('mt-1 flex gap-1 text-sm leading-normal font-semibold', className)}>
        <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={2.5} />
        <span className="min-w-0">{trackLine(match, visibleChecks(match))}</span>
      </span>
    </>
  );
}

/** 맞지 않거나 끝난 유형에서는 더 확인하라고 하지 않는다. */
const visibleChecks = ({ verdict, checks }: TrackMatch) =>
  verdict === TrackVerdict.BLOCKED || verdict === TrackVerdict.CLOSED ? [] : checks;

function TrackPanel({ match, documents }: { match: TrackMatch } & Pick<Props, 'documents'>) {
  const { track, items, stages } = match;
  const checks = visibleChecks(match);
  const noLimit = noLimitText(match);
  return (
    <>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3">
        <h3 className="text-[0.9375rem] font-bold">{track.name} 기준</h3>
        <HousingSourceLink source={track.source} documents={documents} />
      </div>
      {noLimit && <p className="pb-1 text-[0.9375rem] font-semibold">{noLimit}</p>}
      {items.length > 0 && (
        <ul className="divide-hub-canvas divide-y">
          {items.map((item) => (
            <MatchRow key={item.key} item={item} />
          ))}
        </ul>
      )}
      {checks.length > 0 && (
        <div className="bg-hub-canvas mt-2 rounded-[0.875rem] px-4 py-3.5 text-sm leading-relaxed">
          <h4 className="font-bold">이 조건은 직접 확인해 주세요</h4>
          <ul className="mt-2 list-disc space-y-1.5 pl-4">
            {checks.map((check, index) => (
              <li key={index}>{check}</li>
            ))}
          </ul>
        </div>
      )}
      {stages.some(({ limitKrw }) => limitKrw !== null) && <StageList stages={stages} />}
    </>
  );
}

function StageList({ stages }: Pick<TrackMatch, 'stages'>) {
  return (
    <div className="mt-4 text-sm leading-relaxed">
      <h4 className="font-bold">단계별 소득 한도</h4>
      <ul className="mt-1.5 space-y-1.5">
        {stages.map(({ label, limitKrw, mine }) => (
          <li
            key={label}
            className={cn(
              'flex flex-wrap justify-between gap-x-3',
              mine ? 'text-hub-blue-ink font-bold' : 'text-hub-muted',
            )}
          >
            <span>
              {label}
              {mine && ' · 내 소득이 드는 단계'}
            </span>
            {limitKrw !== null && (
              <span className="tabular-nums">월 {formatManwon(limitKrw)}까지</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
