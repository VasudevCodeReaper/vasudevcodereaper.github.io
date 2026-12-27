"""Refresh the LeetCode numbers on the page: python3 tools/leetcode.py

Reads the public profile and rewrites data/leetcode.js. Nothing is written if the answer looks wrong.
"""
import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

USER = "Vasudev_Varshney"
QUERY = """query page($u: String!) {
  matchedUser(username: $u) {
    submitStatsGlobal { acSubmissionNum { difficulty count } }
    languageProblemCount { languageName problemsSolved }
  }
  userContestRanking(username: $u) { topPercentage badge { name } }
  userContestRankingHistory(username: $u) { attended ranking rating problemsSolved totalProblems contest { title startTime } }
}"""


def day(seconds):
    return datetime.fromtimestamp(seconds, timezone.utc).date().isoformat()


request = urllib.request.Request(
    "https://leetcode.com/graphql/",
    json.dumps({"query": QUERY, "variables": {"u": USER}}).encode(),
    {"Content-Type": "application/json", "Referer": "https://leetcode.com/", "User-Agent": "Mozilla/5.0"},
)
with urllib.request.urlopen(request, timeout=30) as answer:
    data = json.load(answer)["data"]

user, rank = data["matchedUser"], data["userContestRanking"]
count = {row["difficulty"].lower(): row["count"] for row in user["submitStatsGlobal"]["acSubmissionNum"]}
cpp = next(row["problemsSolved"] for row in user["languageProblemCount"] if row["languageName"] == "C++")
contests = [
    [day(c["contest"]["startTime"]), c["contest"]["title"], round(c["rating"]), c["ranking"], c["problemsSolved"], c["totalProblems"]]
    for c in data["userContestRankingHistory"]
    if c["attended"] and c["ranking"]  # place 0 means signed up but did not take part
]
assert count["all"] and contests, "the profile came back empty"

page = {
    "read": datetime.now(timezone.utc).date().isoformat(),
    "title": (rank["badge"] or {}).get("name", ""),
    "top": rank["topPercentage"],
    "solved": {**count, "cpp": cpp},
    "contests": contests,
}
lines = [f"  {json.dumps(key)}: " + ("[\n" + ",\n".join(f"    {json.dumps(row)}" for row in value) + "\n  ]" if isinstance(value, list) else json.dumps(value)) for key, value in page.items()]
target = Path(__file__).resolve().parent.parent / "data" / "leetcode.js"
target.write_text("// From my public LeetCode profile. Refresh with: python3 tools/leetcode.py\n// contests: day, name, rating afterwards, place, problems solved, problems set\nwindow.LEETCODE = {\n" + ",\n".join(lines) + "\n};\n")
print(f"{count['all']} solved, {len(contests)} contests, rating {contests[-1][2]}, written to {target}")
