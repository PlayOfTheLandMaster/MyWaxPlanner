-- A pair's length in centimetres (the owner's request), optional. Whole
-- centimetres, as skis are sold; 50 to 250 covers a child's pair to the
-- longest classic race ski with room to spare.
alter table public.skis
  add column length_cm smallint check (length_cm between 50 and 250);

comment on column public.skis.length_cm is 'Length in cm, as printed on the ski; optional.';
