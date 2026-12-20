# The demo season

A made-up skier, **Sam T.**, for screenshots and for trying charts. `load.sh`
puts it into a **local** copy of the database; on the live site it is only in
the owner's demonstration account (below).

- Sign in to the local app as `season@test.local`, password `LocalOnly-2026!`
  (a password for the local copy only).
- Four pairs of skis: Cold skate, Warm skate, Classic waxable, Classic skin.
- A wax box of 10 glide and 10 grip waxes, all from the shared list.
- About 80 rated ski days: last season (late November 2025 to March 2026)
  and the start of this one, at Canmore Nordic Centre and Peter Lougheed
  (Pocaterra). **Peter Lougheed is classic only**, so every skate day is at
  Canmore.

The numbers are invented, with patterns hidden in them on purpose (which wax
is really better, which skate pair suits which temperature), so a chart can
show whether it finds them. The seed is fixed: every load gives the same
season, so a screenshot can be taken again after a reset.

## Load it

With the local stack running (`npx supabase start`), from the repository root:

```bash
bash scripts/demo-season/load.sh
```

It makes the account the first time, then replaces its skis, waxes, wax jobs
and conditions on each run. `gen.py` writes the SQL; change the season there.

## The live demonstration account

`live.sql` builds the same season (same skis, waxes and hidden patterns, with
the database's own seeded random numbers) for one account on the live site:
the owner's demonstration account, chosen on 20 December 2026. It refuses an
account that already has skis or wax jobs, so it cannot overwrite anything.
A change to the season in `gen.py` has to be made in `live.sql` too.
