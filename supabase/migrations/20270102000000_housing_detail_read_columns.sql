-- 목록·지도·캘린더가 읽는 값만 result에서 미리 꺼내 둔다.
-- result는 한 건이 평균 40KB라 `result -> 'facts'`만 골라도 DB가 전체를 풀어 읽어야 했고,
-- 여러 화면이 한꺼번에 읽으면 제한 시간을 넘겼다.
-- 생성 열이라 result가 바뀌면 DB가 함께 바꾼다. 게시 코드는 이 열에 쓰지 않는다.
-- 표를 다시 쓰는 동안 읽기와 쓰기가 잠깐 멈춘다. 오래 기다리며 다른 조회를 막지 않게 한다.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

alter table public.housing_notice_details
  add column facts jsonb generated always as (result -> 'facts') stored,
  add column brief jsonb generated always as (result -> 'brief') stored,
  add column locations jsonb generated always as (result -> 'locations') stored,
  add column unresolved jsonb generated always as (result -> 'unresolved') stored,
  -- 일정이나 신청 방법에 선착순이 적혀 있는지. noticeState.ts의 mentionsRolling과 같은 규칙이다.
  add column mentions_rolling boolean generated always as (
    jsonb_path_query_array(
      result, '$.sections[*] ? (@.id == "schedule" || @.id == "howToApply")'
    )::text like '%선착순%'
  ) stored,
  -- 출생·출산을 적은 본문 조각. 소득 기준을 올리는지는 birthRelief.ts가 이 조각으로 판정한다.
  add column birth_blocks jsonb generated always as (
    jsonb_path_query_array(
      result,
      '$.sections[*].blocks[*] ? (exists (@.** ? (@.type() == "string" && @ like_regex "출생|출산")))'
    )
  ) stored;

commit;

notify pgrst, 'reload schema';
