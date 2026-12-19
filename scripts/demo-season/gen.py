"""A made-up ski season for the demo account (season@test.local).

Writes SQL to stdout. Deterministic (fixed seed), so every run gives the same
season: the screenshots for promotion can be taken again after a reset.
LOCAL DATABASE ONLY. Run it through load.sh, which looks up the ids.

    python3 gen.py <user id> <Canmore Nordic Centre id> <Peter Lougheed (Pocaterra) id>

Peter Lougheed (Pocaterra) is groomed for classic only, so every skate day is
at Canmore.
"""
import sys
import math
import random
import uuid
from datetime import date, datetime, timedelta, timezone

random.seed(20261219)
U, CANMORE, POCATERRA = sys.argv[1:4]

GLIDE = [  # brand, name
    ("Swix", "PS5 Turquoise"), ("Swix", "PS6 Blue"), ("Swix", "PS7 Violet"), ("Swix", "PS8 Red"), ("Swix", "PS10 Yellow"),
    ("Toko", "Performance Hot Wax blue"), ("Toko", "High Performance Hot Wax universal"),
    ("Vauhti", "Pace GW Polar Wax"), ("Vauhti", "Klaebo Speed Pro Universal"), ("Vauhti", "Go Easy Warm Glide Wax"),
]
GRIP = [
    ("Toko", "Nordic GripWax X-Cold"), ("Rex", "N31 Green"), ("Vauhti", "PURE RACE Blue"), ("Rex", "N21 Blue"),
    ("Vauhti", "PURE RACE Violet"), ("Vauhti", "PURE RACE Silver"), ("Rex", "N11 Yellow"),
    ("Toko", "Nordic Klister red"), ("Vauhti", "PURE RACE Violet Klister"), ("Toko", "Nordic Klister yellow"),
]
# Hidden "truth" the ratings follow, so the charts have something to find:
# how good each wax really is when it is in its range (glide speed / grip hold).
QUALITY = {
    "PS5 Turquoise": 0.2, "PS6 Blue": 0.4, "PS7 Violet": 0.5, "PS8 Red": 0.1, "PS10 Yellow": -0.3,
    "Performance Hot Wax blue": 0.0, "High Performance Hot Wax universal": -0.2,
    "Pace GW Polar Wax": 0.6, "Klaebo Speed Pro Universal": 0.3, "Go Easy Warm Glide Wax": -0.1,
    "Nordic GripWax X-Cold": 0.1, "N31 Green": 0.3, "PURE RACE Blue": 0.6, "N21 Blue": 0.0,
    "PURE RACE Violet": 0.5, "PURE RACE Silver": 0.2, "N11 Yellow": -0.2,
    "Nordic Klister red": 0.0, "PURE RACE Violet Klister": 0.4, "Nordic Klister yellow": -0.1,
}
# Durability: how long a wax lasts, -1..+1 on the 1-5 scale.
LASTS = {"PS5 Turquoise": 0.5, "Pace GW Polar Wax": 0.4, "PS10 Yellow": -0.5, "Go Easy Warm Glide Wax": -0.4,
         "High Performance Hot Wax universal": -0.2, "N11 Yellow": -0.4, "PURE RACE Blue": 0.3}

def sid():
    return str(uuid.uuid4())

def q(v):
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return repr(round(v, 2)) if isinstance(v, float) else str(v)
    if isinstance(v, list):
        return "array[" + ",".join(q(x) for x in v) + "]::text[]" if v else "'{}'::text[]"
    return "'" + str(v).replace("'", "''") + "'"

def ins(table, row):
    cols = ",".join(row)
    vals = ",".join(q(v) for v in row.values())
    return f"insert into public.{table} ({cols}) values ({vals});"

out = []
out.append("begin;")
out.append(f"update public.profiles set first_name='Sam', last_initial='T', display_name='Sam T.', waxing_style='expert', waxes_for='own', home_venue_id='{CANMORE}' where id='{U}';")

# Skis: two skate pairs (one for cold snow, one for warm), one waxable classic, one skin classic.
SKIS = {
    "skate_cold": dict(id=sid(), name="Cold skate", technique="skate", category=None, brand="Fischer", model="Speedmax 3D Skate", grind="Cold fine", length_cm=186),
    "skate_warm": dict(id=sid(), name="Warm skate", technique="skate", category=None, brand="Madshus", model="Redline 4.0 Skate", grind="Universal warm", length_cm=187),
    "classic_wax": dict(id=sid(), name="Classic waxable", technique="classic", category="waxable", brand="Salomon", model="S/Lab Classic", grind="Classic cold", length_cm=202),
    "classic_skin": dict(id=sid(), name="Classic skin", technique="classic", category="skin", brand="Atomic", model="Redster C9 Skintec", grind="Universal", length_cm=201),
}
for s in SKIS.values():
    out.append(ins("skis", dict(user_id=U, **s)))

# The wax box: user_products rows for the shared waxes, looked up by brand and name.
def up_sql(brand, name, var):
    return (f"insert into public.user_products (id, user_id, product_id, amount_left) select '{var}', '{U}', p.id, 'full' "
            f"from public.products p join public.brands b on b.id=p.brand_id where p.created_by is null and b.name={q(brand)} and p.name={q(name)} limit 1;")

UP = {}
for brand, name in GLIDE + GRIP + [("Swix", "Skin Care")]:
    UP[name] = sid()
skin_care = None
out.extend(up_sql(b, n, UP[n]) for b, n in GLIDE + GRIP)

# Product facts needed for choosing: the printed ranges (air), from the catalogue (kept in step by hand).
RANGE = {
    "PS5 Turquoise": (-18, -10), "PS6 Blue": (-12, -6), "PS7 Violet": (-8, -2), "PS8 Red": (-4, 4), "PS10 Yellow": (0, 10),
    "Performance Hot Wax blue": (-30, -10), "High Performance Hot Wax universal": (-16, 0),
    "Pace GW Polar Wax": (-25, -5), "Klaebo Speed Pro Universal": (-10, 5), "Go Easy Warm Glide Wax": (-3, 7),
    "Nordic GripWax X-Cold": (-30, -12), "N31 Green": (-20, -8), "PURE RACE Blue": (-20, -5), "N21 Blue": (-8, -2),
    "PURE RACE Violet": (-7, -2), "PURE RACE Silver": (-4, 1), "N11 Yellow": (-2, 2),
    "Nordic Klister red": (-8, 2), "PURE RACE Violet Klister": (-6, 2), "Nordic Klister yellow": (-2, 10),
}
KLISTER = {"Nordic Klister red", "PURE RACE Violet Klister", "Nordic Klister yellow"}

def pick(names, t, miss=0.25):
    """The skier's choice: a wax whose range covers the forecast, usually; sometimes a near miss."""
    fits = [n for n in names if RANGE[n][0] <= t <= RANGE[n][1]]
    if fits and random.random() > miss:
        # Prefer the tighter range (a specialist), with some habit noise.
        fits.sort(key=lambda n: (RANGE[n][1] - RANGE[n][0]) + random.uniform(0, 6))
        return fits[0]
    names = sorted(names, key=lambda n: min(abs(t - RANGE[n][0]), abs(t - RANGE[n][1])))
    return random.choice(names[:3])

def fit(name, t):
    """1 inside the range, falling off by 0.25 a degree outside it."""
    lo, hi = RANGE[name]
    d = 0 if lo <= t <= hi else min(abs(t - lo), abs(t - hi))
    return max(0.0, 1 - 0.25 * d)

def clamp(x, lo=1, hi=5):
    return max(lo, min(hi, int(round(x))))

# Days: last season (late Nov 2025 to end of Mar 2026) and the start of this one.
days = []
d = date(2025, 11, 22)
while d <= date(2026, 3, 29):
    if random.random() < 0.50 or d.weekday() >= 5 and random.random() < 0.75:
        days.append(d)
    d += timedelta(days=1)
d = date(2026, 11, 28)
while d <= date(2026, 12, 17):
    if random.random() < 0.45:
        days.append(d)
    d += timedelta(days=1)

def season_temp(day):
    """A smooth seasonal curve (coldest mid-January) plus spells."""
    base = date(day.year if day.month >= 7 else day.year - 1, 7, 1)
    n = (day - base).days  # 0 = 1 July
    seasonal = 0.5 - 10 * math.cos((n - 200) / 365 * 2 * math.pi) + 0.07 * (n - 200)  # coldest mid-January, milder into March
    return seasonal

spell = 0.0
prev_new = 0
sessions = []
last_wax = {}  # ski key -> session for carry days
for day in sorted(days):
    spell = 0.7 * spell + random.gauss(0, 3.2)  # cold snaps and chinooks
    if random.random() < 0.07:
        spell += random.choice([-9, 9])  # a sudden snap or chinook
    # Skate or classic first: Pocaterra is classic only, so the technique decides where.
    skating = random.random() < 0.52
    classic_away = (day.weekday() >= 5 and random.random() < 0.75) or random.random() < 0.35
    venue = POCATERRA if not skating and classic_away else CANMORE
    t = season_temp(day) + spell + (-2.5 if venue == POCATERRA else 0.8)
    t = max(-27, min(9, t))
    new_snow = max(0, random.gauss(2 if venue == POCATERRA else 0.5, 5)) if random.random() < 0.35 else 0
    # Snow type from temperature, new snow and how long since the last fall.
    if new_snow >= 4:
        snow = "falling" if random.random() < 0.4 else "fresh_set"
    elif t > 0.5:
        snow = "wet"
    elif venue == CANMORE and (day.month in (11, 12) and day.day < 20):
        snow = "man_made"
    elif t > -3 and random.random() < 0.5:
        snow = "transformed"
    elif random.random() < 0.15:
        snow = "icy"
    else:
        snow = "fine_grained" if t < -6 else "transformed"
    snow_t = min(0, t - random.uniform(0.5, 3))
    humid = "wet" if t > -1 else ("dry" if t < -10 else "mid")
    sky = random.choice(["sun", "sun", "partly_cloudy", "overcast"] + (["snowing"] if new_snow else []))
    wind = round(abs(random.gauss(8, 7)), 1)
    track = "glazed" if snow in ("icy",) or (snow == "transformed" and random.random() < 0.3) else random.choice(["freshly_groomed", "freshly_groomed", "skied_in", "soft" if t > -2 else "freshly_groomed"])
    forecast_t = t + random.gauss(0, 1.6)  # the forecast is close, not exact

    # Which ski: skate about half the days; classic skin on warm or changeable days.
    if skating:
        key = "skate_cold" if forecast_t < -6 or (forecast_t < -3 and random.random() < 0.4) else "skate_warm"
        if random.random() < 0.3:  # habit, or the other pair was in the car
            key = random.choice(["skate_cold", "skate_warm"])
    elif ((-3 < forecast_t < 3 or snow in ("transformed", "icy", "wet")) and random.random() < 0.6) or random.random() < 0.25:
        key = "classic_skin"
    else:
        key = "classic_wax"
    ski = SKIS[key]

    # Carry over a recent wax job sometimes (a later day on the same wax).
    prev = last_wax.get(key)
    carry = prev is not None and (day - prev["day"]).days <= 4 and prev["carry_day"] < 4 and random.random() < 0.3

    glide = prev["glide"] if carry else pick([n for n, _ in [(g[1], 0) for g in GLIDE]], forecast_t)
    grip = None
    if key == "classic_wax":
        names = [g[1] for g in GRIP]
        if snow in ("transformed", "icy", "wet") or forecast_t > -1:
            names = [n for n in names if n in KLISTER] or names
        else:
            names = [n for n in names if n not in KLISTER]
        grip = prev["grip"] if carry and prev.get("grip") else pick(names, forecast_t, miss=0.32)

    carry_day = prev["carry_day"] + 1 if carry else None
    # Ratings follow the hidden truth.
    g_fit = fit(glide, snow_t + 2)  # glide judged close to the snow
    ski_bonus = {"skate_cold": 0.5 if t < -6 else -0.4, "skate_warm": 0.5 if t > -4 else -0.3}.get(key, 0)
    wear = -0.6 * (carry_day - 1) if carry_day else 0
    glide_r = clamp(1.1 + 2.5 * g_fit + QUALITY[glide] + ski_bonus + wear + (-0.4 if snow in ("dirty", "man_made") else 0) + random.gauss(0, 0.7))
    grip_r = kick = None
    if key == "classic_wax":
        lo, hi = RANGE[grip]
        mid = (lo + hi) / 2
        k_fit = fit(grip, t)
        grip_r = clamp(1.0 + 2.7 * k_fit + QUALITY[grip] + wear + random.gauss(0, 0.6))
        kick = "good" if k_fit > 0.6 and random.random() < 0.85 else ("slipping" if t > mid else "icing")
        if snow in ("falling", "fresh_set") and t > -2 and random.random() < 0.5:
            kick = "icing"
            grip_r = min(grip_r, 2)
    elif key == "classic_skin":
        grip_r = clamp(3.0 + (0.8 if snow in ("transformed", "icy", "wet") else -0.5 if t < -8 else 0) + random.gauss(0, 0.5))
        kick = "good" if grip_r >= 3 else "slipping"
    lasts = clamp(3 + LASTS.get(glide, 0) + (-0.8 if snow in ("man_made", "icy", "transformed") else 0.3) + wear + random.gauss(0, 0.6))
    km = round(random.choice([8, 10, 12, 15, 15, 18, 20, 25, 30]) + random.uniform(-1, 1), 1)
    speed = (15.5 if ski["technique"] == "skate" else 12.0) + 0.6 * (glide_r - 3) - (0.8 if snow in ("falling", "wet") else 0) + random.gauss(0, 0.7)
    pace = round(3600 / speed)
    hours = round(km * pace / 3600 + random.uniform(0.05, 0.3), 2)
    race = random.random() < 0.06 and not carry
    hour = random.choice([9, 10, 10, 11, 13, 14])
    at = datetime(day.year, day.month, day.day, hour + 7, 0, tzinfo=timezone.utc)  # Mountain time → UTC

    fid, aid, s_id = sid(), sid(), sid()
    out.append(ins("conditions", dict(id=fid, user_id=U, venue_id=venue, observed_at=at.isoformat(), source="forecast",
        air_temp_c=round(forecast_t, 1), air_temp_min_c=round(forecast_t - random.uniform(1, 3), 1), air_temp_max_c=round(forecast_t + random.uniform(1, 3), 1),
        snow_temp_c=round(min(0, forecast_t - 1.5), 1), snow_temp_estimated=True, air_rh_pct=(random.randint(85, 98) if humid == 'wet' else random.randint(40, 65) if humid == 'dry' else random.randint(60, 85)),
        snow_type=snow, new_snow_cm=round(new_snow, 1), sky=sky, wind_kmh=wind)))
    out.append(ins("conditions", dict(id=aid, user_id=U, venue_id=venue, observed_at=at.isoformat(), source="observed",
        air_temp_c=round(t, 1), snow_temp_c=round(snow_t, 1), snow_temp_estimated=False, snow_type=snow,
        snow_humidity_band=humid, new_snow_cm=round(new_snow, 1), sky=sky, wind_kmh=wind, track=track)))
    track_pick = lambda: random.choice([None, None, "in_track", "out_of_track"])
    out.append(ins("wax_sessions", dict(
        id=s_id, user_id=U, occurred_at=at.isoformat(), status="completed", technique=ski["technique"], ski_id=ski["id"],
        mode="race" if race else "recreational", event_name=random.choice(["Canmore Loppet", "Bow Valley Classic", "Club time trial"]) if race else None,
        venue_id=venue, forecast_conditions_id=fid, actual_conditions_id=aid,
        glide_rating=glide_r, grip_rating=grip_r, durability_rating=lasts, durability_km=km, durability_hours=hours,
        kick_feel=kick, waxed_at=(at - timedelta(days=(day - prev["day"]).days if carry else 0, hours=0 if carry else 14)).isoformat(),
        done_at=(at + timedelta(hours=hours)).isoformat(), carried_from=prev["root"] if carry else None,
        glide_track=track_pick(), grip_track=track_pick() if ski["technique"] == "classic" else None,
        pace_s_per_km=pace, notes=None,
    )))
    # Layers: a glide layer; on the waxable classic a kick layer (and a binder under klister); on the skin a skin care layer.
    def layer(zone, pos, role, name, method, iron=None):
        out.append(f"insert into public.wax_session_layers (user_id, session_id, zone, position, layer_role, product_id, user_product_id, method, iron_temp_c) "
                   f"select '{U}', '{s_id}', '{zone}', {pos}, '{role}', up.product_id, up.id, {q(method)}, {q(iron)} from public.user_products up where up.id='{UP[name]}';")
    layer("glide", 1, "temperature", glide, "iron", 130 if RANGE[glide][1] <= -6 else 120)
    if key == "classic_wax":
        layer("grip", 1, "kick", grip, "rub_on" if grip in KLISTER else "cork")
    if not carry:
        last_wax[key] = dict(day=day, root=s_id, carry_day=1, glide=glide, grip=grip)
    else:
        prev["carry_day"] += 1
        prev["day"] = day
    sessions.append((day, key, glide, grip, glide_r, grip_r))

out.append("commit;")
print("\n".join(out))
print(f"-- {len(sessions)} sessions, {len(set(s[0] for s in sessions))} days", file=sys.stderr)
from collections import Counter
print(Counter(s[1] for s in sessions), file=sys.stderr)
