-- A box's name is unique per skier whatever its capitals: "race box" was
-- accepted beside "Race box" (found walking the screens on 8 December 2026),
-- and the two looked like one box twice in the planner's pull-down. The
-- existing unique (user_id, name) stays; this one is stricter. No live rows
-- clashed when it was added.
create unique index wax_boxes_user_name_any_case on public.wax_boxes (user_id, lower(name));
