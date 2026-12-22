#!/usr/bin/env python3
"""Build the management progress dashboard.

Outputs:
  * site/index.html: the dashboard web page (published to GitHub Pages by .github/workflows/progress-dashboard.yml)
  * the pinned dashboard issue body (a short summary + link to the page)

Usage:
  python3 tools/backlog/progress.py                  # write site/index.html and update the pinned issue
  python3 tools/backlog/progress.py --html-only      # only write site/index.html (local preview)
Progress is weighted by task size (XS=1, S=2, M=3, L=5, XL=8), read from the plan files (M for issues outside them).
A closed issue counts its whole weight; an open one counts weight x ticked boxes / all boxes in its body.
Issues closed as not planned are out of scope. The v1.1 parts and the website phases come from docs/delivery/v11-parts.json.
"""
import html
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import backlog  # noqa: E402

REPO = os.environ.get("GITHUB_REPOSITORY", "frentex-tech/jazlah")
OWNER = REPO.split("/")[0]
WEIGHT = {"XS": 1, "S": 2, "M": 3, "L": 5, "XL": 8}
MAP_FILE = backlog.ROOT / "docs" / "delivery" / "issue-map.json"
PARTS_FILE = backlog.ROOT / "docs" / "delivery" / "v11-parts.json"
BOX = re.compile(r"^\s*[-*] \[([ xX])\]", re.M)
LINKS = re.compile(r"\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?|refs?)\b:?((?:[\s,]*(?:and\s+)?#\d+)+)", re.I)
# An open issue with an open PR linked to it (Closes/Fixes/Resolves/Refs) counts at least this share:
# the code is written and in review. Ticked boxes count instead when they say more.
PR_FLOOR = 0.5
OUT = backlog.ROOT / "site" / "index.html"
PAGE_URL = f"https://{OWNER}.github.io/{REPO.split('/')[1]}/"
AREA_AR = {"api": "Backend", "mobile": "Mobile App", "web": "Website", "dashboard": "Dashboards",
           "design": "UI/UX Design", "infra": "DevOps", "qa": "QA", "docs": "Docs"}


def gh(path, method="GET", body=None):
    args = ["gh", "api", "-X", method, path]
    if body is not None:
        args += ["--input", "-"]
    out = subprocess.run(args, input=json.dumps(body) if body else None, capture_output=True, text=True, check=True)
    return json.loads(out.stdout) if out.stdout.strip() else {}


def paged(path):
    res, page = [], 1
    while True:
        chunk = gh(f"{path}{'&' if '?' in path else '?'}per_page=100&page={page}")
        res += chunk
        if len(chunk) < 100:
            return res
        page += 1


def linked_issues(body):
    """
    >>> sorted(linked_issues("Closes #12, #13 and #14. Refs #9\\nsee #99"))
    [9, 12, 13, 14]
    """
    return {int(n) for m in LINKS.findall(body or "") for n in re.findall(r"#(\d+)", m)}


def share(issue, active=False):
    """The done fraction of an issue: 1 closed, ticked/all boxes open, None when closed as not planned.
    An active issue (an open PR or the in-progress label) counts at least PR_FLOOR.

    >>> share({"state": "open", "body": "- [x] a\\n  - [ ] b\\n* [X] c\\n- [ ] d"})
    0.5
    >>> share({"state": "open", "body": None}), share({"state": "closed", "state_reason": "not_planned"})
    (0.0, None)
    >>> share({"state": "open", "body": "- [x] a\\n- [ ] b\\n- [ ] c\\n- [ ] d"}, active=True)
    0.5
    """
    if not issue:
        return 0.0
    if issue["state"] == "closed":
        return None if issue.get("state_reason") == "not_planned" else 1.0
    boxes = BOX.findall(issue.get("body") or "")
    done = sum(b != " " for b in boxes) / len(boxes) if boxes else 0.0
    return max(done, PR_FLOOR) if active else done


def percent(units):
    """units: (weight, share) pairs; shares of None (not planned) are out of scope.

    >>> percent([(3, 1.0), (5, 0.5), (8, None), (2, 0.0)])
    55
    """
    units = [u for u in units if u[1] is not None]
    tot = sum(w for w, _ in units)
    return round(100 * sum(w * f for w, f in units) / tot) if tot else 0


def collect():
    plan = backlog.load()
    state = json.loads(MAP_FILE.read_text())
    issues = {i["number"]: i for i in paged(f"repos/{REPO}/issues?state=all") if "pull_request" not in i}
    key_of = {v["number"]: k for k, v in state["issues"].items()}
    iss = {k: issues.get(v["number"]) for k, v in state["issues"].items()}
    now = datetime.now(timezone.utc)
    week = (now - timedelta(days=7)).isoformat()
    pulls = paged(f"repos/{REPO}/pulls?state=all")
    merged = [p for p in pulls if p.get("merged_at")]
    open_prs = [p for p in pulls if p["state"] == "open"]
    in_review = {n for p in open_prs for n in linked_issues(p.get("body"))}

    def active(i):
        return bool(i) and i["state"] == "open" and (
            i["number"] in in_review or any(l["name"] == "in-progress" for l in i["labels"]))

    def sh(i):
        return share(i, active(i))

    def closed(k):
        i = iss.get(k)
        return bool(i) and i["state"] == "closed" and i.get("state_reason") != "not_planned"

    def unit(t):
        return WEIGHT[t.meta["size"]], sh(iss.get(t.key))

    def pct(ts):
        return percent([unit(t) for t in ts])

    def in_scope(ts):
        return [t for t in ts if unit(t)[1] is not None]

    def weight_of(n):
        t = plan.tasks.get(key_of.get(n))
        return WEIGHT[t.meta["size"]] if t else WEIGHT["M"]

    def issue_units(nums):
        return {n: (weight_of(n), sh(issues.get(n))) for n in nums}

    def group(title_ar, title_en, units):
        live = [u for u in units.values() if u[1] is not None]
        return {"title_ar": title_ar, "title_en": title_en, "pct": percent(live),
                "done": sum(f == 1 for _, f in live), "total": len(live)}

    extra = json.loads(PARTS_FILE.read_text())
    parts, part_units = [], {}
    for k in sorted(p for p in extra if p.isdigit()):
        units = issue_units(extra[k]["issues"])
        part_units.update(units)
        parts.append({"n": k, **group(extra[k]["title_ar"], extra[k]["title_en"], units)})
    # The part being built is set by hand in the JSON; leftovers of earlier parts don't hold it back.
    v11_current = str(extra.get("current") or next((p["n"] for p in parts if p["pct"] < 100), ""))
    for p in parts:
        p["status"] = ("current" if p["n"] == v11_current else "done" if p["pct"] == 100
                       else "wrapped" if v11_current and int(p["n"]) < int(v11_current) else "planned")
    web_phases, web_units = [], {}
    for i, ph in enumerate(extra["website"]["phases"]):
        # a phase without an issue (shipped through PRs only) counts as one done M task
        units = issue_units(ph["issues"]) or {f"web{i}": (WEIGHT["M"], 1.0 if ph.get("done") else 0.0)}
        web_units.update(units)
        web_phases.append(group(ph["title_ar"], ph["title_en"], units))

    # A task listed in v11-parts.json counts in its v1.1 part (or the website) only, not in v1.0.
    moved = set(part_units) | set(web_units)

    def v10(ts):
        return [t for t in ts if state["issues"].get(t.key, {}).get("number") not in moved]

    launch_names = [s.name for s in plan.sprints if not s.name.startswith("Post-launch")]
    lt = v10(t for t in plan.tasks.values() if t.sprint in launch_names)
    launch_units = {state["issues"][t.key]["number"] if t.key in state["issues"] else t.key: unit(t) for t in lt}
    project = {**launch_units, **part_units, **web_units}  # one entry per issue
    current = next((s for s in launch_names if any(not closed(t.key) for t in in_scope(lt) if t.sprint == s)), None)

    sprints = []
    for i, s in enumerate(plan.sprints):
        all_ts = [t for t in plan.tasks.values() if t.sprint == s.name]
        ts = v10(all_ts)
        p = pct(ts)
        status = ("moved" if not in_scope(ts) else "done" if p == 100 else "current" if s.name == current
                  else ("active" if p else "planned"))
        title = s.name.split(" — ", 1)
        sprints.append({"n": title[0], "name": title[1] if len(title) > 1 else "", "pct": p, "status": status,
                        "done": sum(closed(t.key) for t in ts), "total": len(in_scope(ts)), "moved": len(all_ts) - len(ts),
                        "post": s.name.startswith("Post-launch")})

    epics = []
    for e in plan.epics.values():
        if e.key == "REL":
            continue
        ts = v10(e.tasks)
        if not in_scope(ts):
            continue
        epics.append({"key": e.key, "title": e.title, "pct": pct(ts), "done": sum(closed(t.key) for t in ts),
                      "total": len(in_scope(ts)), "sprint": e.sprints[0].split(" — ")[0],
                      "post": e.sprints[0].startswith("Post-launch")})

    areas = []
    for a in AREA_AR:
        ts = [t for t in lt if t.meta["area"] == a]
        if ts:
            areas.append({"area": AREA_AR[a], "pct": pct(ts), "done": sum(closed(t.key) for t in ts), "total": len(in_scope(ts))})

    people = sorted({p["user"]["login"] for p in pulls} |
                    {a["login"] for i in issues.values() for a in i.get("assignees", [])})
    team = []
    for u in people:
        mine = [i for i in issues.values() if i["number"] in key_of and key_of[i["number"]] in plan.tasks
                and any(a["login"] == u for a in i.get("assignees", []))]
        done = [i for i in mine if i["state"] == "closed"]
        team.append({"login": u, "done": len(done), "open": len(mine) - len(done),
                     "points": round(sum(weight_of(i["number"]) * (sh(i) or 0) for i in mine)),
                     "prs": sum(1 for p in merged if p["user"]["login"] == u),
                     "prs_week": sum(1 for p in merged if p["user"]["login"] == u and p["merged_at"] >= week)})

    def row(i):
        k = key_of.get(i["number"])
        t = plan.tasks.get(k)
        return {"n": i["number"], "title": t.title if t else i["title"], "key": k or "",
                "area": AREA_AR.get(t.meta["area"], "") if t else "", "url": i["html_url"],
                "who": ", ".join(a["login"] for a in i.get("assignees", [])), "at": (i.get("closed_at") or "")[:10]}

    task_issues = [i for i in issues.values() if i["number"] in key_of and key_of[i["number"]] in plan.tasks]
    tracked = [issues[n] for n in project if n in issues]  # every issue the ring counts
    in_progress = [row(i) for i in tracked if active(i) or (i["state"] == "open" and i.get("assignees"))]
    recent = sorted([i for i in task_issues if i["state"] == "closed" and (i.get("closed_at") or "") >= week],
                    key=lambda x: x["closed_at"], reverse=True)
    waiting = [row(i) for i in tracked if i["state"] == "open"
               and any(l["name"] in ("needs-client", "blocked") for l in i["labels"])]

    return {
        "updated": now, "overall": percent(project.values()),
        "done": sum(f == 1 for _, f in project.values()), "total": sum(f is not None for _, f in project.values()),
        "launch": pct(lt), "launch_done": sum(closed(t.key) for t in lt), "launch_total": len(in_scope(lt)),
        "parts": parts, "v11_current": v11_current, "web": percent(web_units.values()), "web_phases": web_phases,
        "current": current, "sprints": sprints, "epics": epics, "areas": areas, "team": team,
        "in_progress": in_progress, "recent": [row(i) for i in recent[:20]], "waiting": waiting,
        "open_prs": [{"n": p["number"], "title": p["title"], "url": p["html_url"], "who": p["user"]["login"]} for p in open_prs],
        "merged_week": sum(1 for p in merged if p["merged_at"] >= week),
        "board": f"https://github.com/orgs/{OWNER}/projects/{state.get('project', {}).get('number', '')}",
    }


# ---------------------------------------------------------------- HTML
CSS = """
:root{--brand:#4A1014;--brand2:#6A1A20;--deep:#240709;--gold:#C99A52;--goldl:#D9AE62;--ember:#8E1F26;
--bg:#F7F0E8;--paper:#FFFBF7;--sand:#EEDFD3;--line:#E9D9CD;--ink:#2A1215;--ink2:#55383A;--muted:#8E7470;--ok:#3F7A4E}
*{box-sizing:border-box}body{margin:0;font-family:'Readex Pro',system-ui,sans-serif;background:var(--bg);color:var(--ink)}
a{color:inherit}.wrap{max-width:1180px;margin:0 auto;padding:0 24px}
header{background:radial-gradient(1200px 400px at 85% -20%,#6A1A20 0,transparent 60%),linear-gradient(135deg,var(--deep),var(--brand));color:#F7F0E8;padding:36px 0 90px}
.top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
.logo{font-family:'El Messiri',serif;font-size:40px;font-weight:700;color:var(--goldl);line-height:1}
.logo small{display:block;font-family:'Readex Pro';font-size:13px;color:#E9CCC6;font-weight:400;margin-top:6px;letter-spacing:.3px}
.pill{display:inline-flex;gap:8px;align-items:center;border:1px solid rgba(217,174,98,.45);color:var(--goldl);padding:7px 14px;border-radius:999px;font-size:13px;text-decoration:none}
.hero{display:grid;grid-template-columns:220px 1fr;gap:36px;align-items:center;margin-top:34px}
.ring{width:200px;height:200px;border-radius:50%;display:grid;place-items:center;position:relative}
.ring .in{width:158px;height:158px;border-radius:50%;background:var(--deep);display:grid;place-items:center;text-align:center}
.ring b{font-family:'El Messiri';font-size:52px;color:var(--goldl);line-height:1}.ring span{font-size:12px;color:#E9CCC6}
.hero h1{font-family:'El Messiri';font-size:34px;margin:0 0 8px}.hero p{margin:0;color:#E9CCC6;line-height:1.8}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:-60px}
.kpi{background:var(--paper);border:1px solid var(--line);border-radius:18px;padding:18px 20px;box-shadow:0 8px 24px -14px rgba(42,18,21,.25)}
.kpi b{display:block;font-family:'El Messiri';font-size:30px;color:var(--brand)}.kpi span{font-size:13px;color:var(--muted)}
section{margin:34px 0}h2{font-family:'El Messiri';font-size:24px;margin:0 0 14px;color:var(--brand)}
h2 small{font-family:'Readex Pro';font-size:13px;color:var(--muted);font-weight:400;margin-inline-start:8px}
.card{background:var(--paper);border:1px solid var(--line);border-radius:18px;padding:18px 20px}
.bar{height:10px;background:var(--sand);border-radius:99px;overflow:hidden}.bar i{display:block;height:100%;background:linear-gradient(90deg,var(--gold),var(--ember));border-radius:99px}
.timeline{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.sp{position:relative}.sp .n{font-size:12px;color:var(--muted)}.sp h3{font-size:15px;margin:4px 0 12px;line-height:1.6;min-height:48px}
.sp .meta{display:flex;justify-content:space-between;font-size:12px;color:var(--ink2);margin-top:8px}
.sp.current{border:2px solid var(--gold)}.sp.done{background:#F2F7F3;border-color:#CFE3D4}.sp.post{opacity:.75}
.tag{font-size:11px;padding:3px 9px;border-radius:99px;background:var(--sand);color:var(--ink2)}
.tag.current{background:var(--gold);color:var(--deep)}.tag.done{background:var(--ok);color:#fff}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:18px}
.mods{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.mod{padding:12px 14px}.mod div{display:flex;justify-content:space-between;font-size:13px;margin-bottom:8px;gap:8px}.mod em{font-style:normal;color:var(--muted);font-size:12px}
table{width:100%;border-collapse:collapse;font-size:14px}th{font-weight:500;color:var(--muted);font-size:12px;text-align:start;padding:8px 6px;border-bottom:1px solid var(--line)}
td{padding:10px 6px;border-bottom:1px solid var(--line)}tr:last-child td{border:0}
.list{list-style:none;margin:0;padding:0}.list li{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line);font-size:14px}
.list li:last-child{border:0}.list a{text-decoration:none}.list a:hover{color:var(--ember)}.muted{color:var(--muted);font-size:12px}
.empty{color:var(--muted);font-size:14px;padding:8px 0}
footer{padding:30px 0 50px;color:var(--muted);font-size:12px;text-align:center}
@media(max-width:900px){.hero{grid-template-columns:1fr}.kpis,.timeline{grid-template-columns:1fr 1fr}.grid2,.mods{grid-template-columns:1fr}}
"""


def esc(s):
    return html.escape(str(s))


def bar(p):
    return f'<div class="bar"><i style="width:{p}%"></i></div>'


def render_html(d):
    ring = f"background:conic-gradient(var(--gold) {d['overall'] * 3.6}deg, rgba(255,255,255,.12) 0)"
    status_txt = {"done": "Done ✓", "current": "Current Sprint", "active": "In Progress", "planned": "Planned", "moved": "Moved to v1.1"}
    sprints = "".join(
        f'<div class="card sp {s["status"]}{" post" if s["post"] else ""}"><div class="n">{esc(s["n"])}</div>'
        f'<h3><bdi>{esc(s["name"])}</bdi></h3>{bar(s["pct"])}<div class="meta"><span>{s["pct"]}% · {s["done"]}/{s["total"]} tasks{(" · %d → v1.1" % s["moved"]) if s["moved"] else ""}</span>'
        f'<span class="tag {s["status"]}">{status_txt[s["status"]]}</span></div></div>' for s in d["sprints"])
    mods = "".join(
        f'<div class="card mod"><div><span>{esc(e["title"])}</span><em>{esc(e["sprint"])}</em></div>{bar(e["pct"])}'
        f'<div style="margin:8px 0 0"><em>{e["done"]}/{e["total"]} tasks</em><em>{e["pct"]}%</em></div></div>'
        for e in d["epics"] if not e["post"])
    part_txt = {"done": "Done ✓", "current": "Current Part", "wrapped": "Closed · leftovers in progress", "planned": "Planned"}
    parts = "".join(
        f'<div class="card sp {p["status"]}"><div class="n">Part {esc(p["n"])}</div>'
        f'<h3><bdi>{esc(p["title_ar"])}</bdi><br><span class="muted">{esc(p["title_en"])}</span></h3>{bar(p["pct"])}'
        f'<div class="meta"><span>{p["pct"]}% · {p["done"]}/{p["total"]} issues</span>'
        f'<span class="tag {p["status"]}">{part_txt[p["status"]]}</span></div></div>' for p in d["parts"])
    web = "".join(
        f'<div class="card mod"><div><span><bdi>{esc(w["title_ar"])}</bdi></span><em>{esc(w["title_en"])}</em></div>{bar(w["pct"])}'
        f'<div style="margin:8px 0 0"><em>{w["done"]}/{w["total"]} done</em><em>{w["pct"]}%</em></div></div>'
        for w in d["web_phases"])
    areas = "".join(f'<tr><td>{esc(a["area"])}</td><td style="width:45%">{bar(a["pct"])}</td><td>{a["pct"]}%</td><td>{a["done"]}/{a["total"]}</td></tr>'
                    for a in d["areas"])
    team = "".join(f'<tr><td><a href="https://github.com/{esc(t["login"])}">@{esc(t["login"])}</a></td><td>{t["done"]}</td><td>{t["open"]}</td>'
                   f'<td>{t["prs"]}</td><td>{t["prs_week"]}</td><td>{t["points"]}</td></tr>' for t in d["team"]) \
        or '<tr><td colspan="6" class="empty">لسه مفيش شغل متسجّل. أول ما الفريق يبدأ هيظهر هنا.</td></tr>'

    def lst(items, empty, right):
        if not items:
            return f'<div class="empty">{empty}</div>'
        return '<ul class="list">' + "".join(
            f'<li><a href="{esc(i["url"])}">#{i["n"]} {esc(i["title"])}</a><span class="muted">{esc(right(i))}</span></li>' for i in items) + "</ul>"

    cur = next((p for p in d["parts"] if p["n"] == d["v11_current"]), None)
    cur_part = f'تحديث v1.1 · الجزء {cur["n"]}: {cur["title_ar"]}' if cur else 'كل أجزاء v1.1 خلصت 🎉'
    upd = d["updated"].astimezone(timezone(timedelta(hours=3))).strftime("%Y-%m-%d %H:%M")
    return f"""<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Jazlah — Project Dashboard</title><meta name="robots" content="noindex">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=El+Messiri:wght@600;700&family=Readex+Pro:wght@300;400;500;600&display=swap" rel="stylesheet">
<style>{CSS}</style></head><body>
<header><div class="wrap">
 <div class="top"><div class="logo">جزلة<small>Jazlah · Project Dashboard · Frentex Tech</small></div>
 <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="pill" href="{esc(d['board'])}">Project Board ↗</a><a class="pill" href="https://github.com/{REPO}">Repository ↗</a></div></div>
 <div class="hero"><div class="ring" style="{ring}"><div class="in"><div><b>{d['overall']}%</b><br><span>Project Progress</span></div></div></div>
 <div><h1><span class="muted" style="color:#E9CCC6;font-size:15px;font-family:Readex Pro">الشغل الحالي</span><br><bdi>{esc(cur_part)}</bdi></h1>
 <p>الدايرة بتوري المشروع كله: نطاق الإطلاق <bdi>(v1.0)</bdi> وأجزاء تحديث <bdi>v1.1</bdi> والموقع، وكل مهمة محسوبة مرة واحدة على قد حجمها. المهمة المفتوحة بتاخد نسبة من الخانات اللي اتعلّم عليها في وصفها، ولو عليها PR مفتوح أو label <bdi>in-progress</bdi> بتاخد {round(PR_FLOOR * 100)}% على الأقل (الكود اتكتب ومستني المراجعة). المهمة اللي اتنقلت لجزء من <bdi>v1.1</bdi> بتتحسب في الجزء ده بس.
 <br>إطلاق <bdi>v1.0</bdi>: <b style="color:var(--goldl)">{d['launch']}%</b> · الموقع: <b style="color:var(--goldl)">{d['web']}%</b>
 <br>الصفحة بتتحدّث أوتوماتيك كل يوم ومع كل تعديل في المهام. آخر تحديث: {upd} (توقيت الرياض)</p></div></div>
</div></header>
<main class="wrap">
 <div class="kpis">
  <div class="kpi"><b>{d['done']}/{d['total']}</b><span>Tasks Done (Project)</span></div>
  <div class="kpi"><b>{len(d['in_progress'])}</b><span>Tasks In Progress</span></div>
  <div class="kpi"><b>{d['merged_week']}</b><span>PRs Merged · last 7 days</span></div>
  <div class="kpi"><b>{len(d['waiting'])}</b><span>Waiting on Client</span></div>
 </div>
 <section><h2>تحديث v1.1<small><bdi>Update v1.1 · 6 Parts</bdi></small></h2><div class="timeline">{parts}</div></section>
 <section><h2>الموقع<small><bdi>Website · apps/landing · {d['web']}%</bdi></small></h2><div class="mods">{web}</div></section>
 <section><h2>إطلاق v1.0<small><bdi>Launch v1.0.0 · {d['launch']}% · {d['launch_done']}/{d['launch_total']} tasks · 7 Sprints + Post-launch</bdi></small></h2><div class="timeline">{sprints}</div></section>
 <section class="grid2">
  <div><h2>شغالين على إيه دلوقتي<small>In Progress</small></h2><div class="card">{lst(d['in_progress'], 'مفيش مهام شغالة حاليًا.', lambda i: " · ".join(x for x in (i['area'], i['who'] and '@' + i['who']) if x))}</div></div>
  <div><h2>خلص آخر ٧ أيام<small>Completed</small></h2><div class="card">{lst(d['recent'], 'لسه مفيش مهام خلصت الأسبوع ده.', lambda i: f"{i['area']} · {i['at']}")}</div></div>
 </section>
 <section class="grid2">
  <div><h2>الفريق<small>Team Activity</small></h2><div class="card"><table><tr><th>Member</th><th>Done</th><th>Open</th><th>PRs</th><th>PRs (7d)</th><th>Points</th></tr>{team}</table></div></div>
  <div><h2>حسب الجزء<small>By Area</small></h2><div class="card"><table><tr><th>Area</th><th></th><th>%</th><th>Tasks</th></tr>{areas}</table></div></div>
 </section>
 <section><h2>مستني العميل<small>Waiting on Client / Blocked</small></h2><div class="card">{lst(d['waiting'], 'مفيش حاجة مستنية العميل 👍', lambda i: i['key'])}</div></section>
 <section><h2>تقدّم أجزاء النظام<small><bdi>Modules (Epics) · Launch scope</bdi></small></h2><div class="mods">{mods}</div></section>
</main>
<footer>Generated automatically from the project plan and GitHub · Frentex Tech</footer>
</body></html>"""


def render_issue(d):
    return "\n".join([
        "# 📊 Jazlah — Project progress",
        f"### 👉 **[Open the live dashboard]({PAGE_URL})**", "",
        f"**Project progress:** {d['overall']}% · **{d['done']}/{d['total']}** done · v1.0 launch: {d['launch']}% · "
        f"v1.1: current part **{d['v11_current'] or '—'}** · website: {d['web']}%",
        f"· in progress: {len(d['in_progress'])} · PRs merged (7 days): {d['merged_week']} · waiting on client: {len(d['waiting'])}", "",
        "**Update v1.1:** " + " · ".join(f"Part {p['n']}: {p['pct']}%" for p in d["parts"]), "",
        f"[Project board]({d['board']}) · updated {d['updated'].strftime('%Y-%m-%d %H:%M')} UTC",
        "", "<sub>Generated by tools/backlog/progress.py — do not edit.</sub>"])


def main():
    if not MAP_FILE.exists():
        print("issue-map.json missing; run tools/backlog/sync.py and commit the map")
        return
    d = collect()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(render_html(d), encoding="utf-8")
    print(f"wrote {OUT}")
    if "--html-only" in sys.argv:
        return
    n = json.loads(MAP_FILE.read_text()).get("dashboard")
    if n:
        gh(f"repos/{REPO}/issues/{n}", "PATCH", {"body": render_issue(d)})
        print(f"dashboard issue #{n} updated")


if __name__ == "__main__":
    main()
