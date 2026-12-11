-- Add explicit departure and arrival IANA timezones to flights
alter table public.flights
  add column if not exists departure_timezone text,
  add column if not exists arrival_timezone text;
