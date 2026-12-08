-- "Does not apply" as a fluoro mark (the owner's request, 8 December 2026,
-- on Account → Wax details): a base cleaner, a wax remover or a fiberlene
-- wipe has no fluoro to know about, and "Don't know" left it tinted as a gap
-- for ever. An enum value cannot be used in the transaction that adds it, so
-- it is used in the next migration (20261262000000).
alter type public.fluoro_status add value if not exists 'not_applicable';
