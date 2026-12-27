-- 20261227097000 되돌리기. 이미 취소한 신고는 돌아오지 않음.
begin;
drop trigger if exists report_cancel_rate_guard on public.chat_reports;
drop trigger if exists report_cancel_rate_guard on public.reports;
drop function if exists runningbom_private.report_cancel_rate_guard();
drop function if exists public.cancel_my_report(text, uuid);
drop table if exists runningbom_private.report_cancels;
commit;
