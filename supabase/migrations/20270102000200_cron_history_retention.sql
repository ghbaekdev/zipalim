-- pg_cron은 실행할 때마다 기록을 한 줄씩 남기고 스스로 지우지 않는다.
-- 탈퇴 처리가 1분마다 돌아 1년에 100MB쯤 쌓이므로 7일 지난 기록은 매일 지운다 (한국 시각 03:40).
select cron.schedule(
  'zipalim-cron-history-retention',
  '40 18 * * *',
  $$delete from cron.job_run_details where end_time < pg_catalog.now() - interval '7 days'$$
);
