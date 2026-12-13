"""Compare two directories from tests/journey.py --replay with synthetic data."""
import argparse
import json
from itertools import accumulate
from pathlib import Path
import re


def compare(before: Path, after: Path):
    notices = corrected = 0
    for story in range(1, 12):
        for which in ("", "-again"):
            name = f"{story}{which}-result.json"
            old, new = (json.loads((root / name).read_text()) for root in (before, after))
            for field in ("outcome", "awards", "spoken"):
                assert old[field] == new[field], (name, field)
            assert list(old["states"]) == list(new["states"]) and len(new["states"]) == 20
            start = new["outcome"]["balance"] - sum(new["awards"])
            for key, state in old["states"].items():
                actual = new["states"][key]
                assert actual["names"] == state["names"], (name, key, "accessible names")
                expected = state["text"]
                # Direct entry originally painted a placeholder before restoring the child.
                if key == "slides" and start and expected.startswith("1/6 Coins: 0 "):
                    expected = expected.replace("1/6 Coins: 0 ", f"1/6 Coins: {start} ", 1)
                    corrected += 1
                assert actual["text"].startswith(expected), (name, key, "phase copy")
                suffix = actual["text"][len(expected):]
                if suffix:
                    # Current notices are grouped with the phase. Compare their actual
                    # event amounts and ledger above, then check any visible suffix.
                    match = re.fullmatch(r" (?:[^+]+ )?\+(\d+) coins? Coins: (\d+)", suffix)
                    assert match, (name, key, suffix)
                    # An announcement can group consecutive awards. Check that both
                    # ends of that group correspond to real running balances.
                    balances = list(accumulate(new["awards"], initial=start))
                    amount, total = map(int, match.groups())
                    assert amount > 0 and total in balances and total - amount in balances, (name, key, suffix)
                    notices += 1
        print("PASS story", story, "first completion and replay")
    print("PASS 22 outcomes and 440 phase snapshots.", corrected, "restored balances,", notices, "temporary notices")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("before", type=Path)
    parser.add_argument("after", type=Path)
    args = parser.parse_args()
    compare(args.before, args.after)
