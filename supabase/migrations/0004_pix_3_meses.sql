-- Lauda — Pix de 3 meses
-- Rode este script UMA vez no Supabase: SQL Editor → New query → colar → Run.
-- Permite o período 'quarter' (3 meses) na tabela de pagamentos Pix.

alter table public.pix_payments drop constraint if exists pix_payments_period_check;
alter table public.pix_payments
  add constraint pix_payments_period_check check (period in ('month', 'quarter', 'year'));
