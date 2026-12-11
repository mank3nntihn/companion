-- Phase 10: Wer in Runde 1 anfängt (Index in game_sessions.players).
-- Danach wechselt der Start jede Runde reihum.
alter table public.game_sessions add column if not exists starter integer;
