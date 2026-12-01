#!/usr/bin/env python3
"""Validate, deduplicate, and assemble 1,500 primary school words into src/data/vocabulary.js."""

import json
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
BATCHES_DIR = PROJECT_ROOT / "vocab_batches"
OUTPUT_FILE = PROJECT_ROOT / "src" / "data" / "vocabulary.js"
TARGET_WORD_COUNT = 1500
REQUIRED_KEYS = ("w", "p", "pos", "zh", "e", "cat", "grade", "ex")
CATEGORY_ORDER = [
    "food", "animals", "nature", "school", "family",
    "body", "city", "sports", "time", "colors",
    "actions1", "actions2", "feelings", "adjectives", "helpers",
]


def validate_entry(entry: dict, source_name: str, index: int) -> None:
    """Validate schema and content integrity of a single vocabulary entry."""
    for key in REQUIRED_KEYS:
        if key not in entry:
            raise ValueError(f"{source_name}[{index}] missing key: {key}")

    word = str(entry["w"]).strip()
    if not word or len(word) > 30:
        raise ValueError(f"{source_name}[{index}] invalid word: {word!r}")

    if not isinstance(entry["grade"], int) or not (1 <= entry["grade"] <= 6):
        raise ValueError(f"{source_name}[{index}] ({word}) invalid grade: {entry['grade']!r}")

    examples = entry["ex"]
    if not isinstance(examples, list) or len(examples) != 2:
        raise ValueError(f"{source_name}[{index}] ({word}) must have exactly 2 examples")

    for ex_idx, pair in enumerate(examples):
        if not isinstance(pair, list) or len(pair) != 2:
            raise ValueError(f"{source_name}[{index}] ({word}) example {ex_idx} not [en, zh]")
        english_sentence, chinese_sentence = str(pair[0]).strip(), str(pair[1]).strip()
        if len(english_sentence) < 5 or len(chinese_sentence) < 2:
            raise ValueError(f"{source_name}[{index}] ({word}) example {ex_idx} too short")


def normalize_entry(entry: dict, entry_id: int) -> dict:
    """Return a clean normalized entry with deterministic numeric ID."""
    return {
        "id": entry_id,
        "w": str(entry["w"]).strip(),
        "p": str(entry["p"]).strip(),
        "pos": str(entry["pos"]).strip(),
        "zh": str(entry["zh"]).strip(),
        "e": str(entry["e"]).strip() or "✨",
        "cat": str(entry["cat"]).strip(),
        "grade": int(entry["grade"]),
        "ex": [
            [str(entry["ex"][0][0]).strip(), str(entry["ex"][0][1]).strip()],
            [str(entry["ex"][1][0]).strip(), str(entry["ex"][1][1]).strip()],
        ],
    }


def load_deduplicated_by_category() -> dict[str, list[dict]]:
    """Load all JSON batches, validate entries, and deduplicate across all categories."""
    batch_files = sorted(BATCHES_DIR.glob("*.json"))
    if not batch_files:
        raise FileNotFoundError(f"No batch JSON files found in {BATCHES_DIR}")

    seen_words: set[str] = set()
    by_category: dict[str, list[dict]] = {cat: [] for cat in CATEGORY_ORDER}
    duplicate_count = 0

    for batch_path in batch_files:
        raw_items = json.loads(batch_path.read_text(encoding="utf-8"))
        if not isinstance(raw_items, list):
            raise ValueError(f"{batch_path.name} root must be a JSON array")

        for idx, item in enumerate(raw_items):
            validate_entry(item, batch_path.name, idx)
            canonical_word = str(item["w"]).strip().lower()
            if canonical_word in seen_words:
                duplicate_count += 1
                continue
            seen_words.add(canonical_word)
            category_id = str(item["cat"]).strip()
            by_category.setdefault(category_id, []).append(item)

    print(f"Loaded {len(seen_words)} unique words across {len(batch_files)} batches (skipped {duplicate_count} cross-batch duplicates).")
    return by_category


def select_balanced_words(by_category: dict[str, list[dict]]) -> list[dict]:
    """Select exactly TARGET_WORD_COUNT words balanced across the 15 islands (100/island target)."""
    total_available = sum(len(items) for items in by_category.values())
    if total_available < TARGET_WORD_COUNT:
        shortfall = TARGET_WORD_COUNT - total_available
        raise RuntimeError(
            f"Only {total_available} unique words available; need {shortfall} more to reach {TARGET_WORD_COUNT}."
        )

    per_island_base = TARGET_WORD_COUNT // len(CATEGORY_ORDER)
    selected: list[dict] = []
    overflow_pool: list[dict] = []

    for cat in CATEGORY_ORDER:
        bucket = by_category.get(cat, [])
        selected.extend(bucket[:per_island_base])
        overflow_pool.extend(bucket[per_island_base:])

    remaining_needed = TARGET_WORD_COUNT - len(selected)
    if remaining_needed > 0:
        selected.extend(overflow_pool[:remaining_needed])

    selected.sort(key=lambda item: (CATEGORY_ORDER.index(item["cat"]), item["grade"], item["w"].lower()))
    return [normalize_entry(item, idx + 1) for idx, item in enumerate(selected)]


def write_vocabulary_module(entries: list[dict]) -> None:
    """Emit the validated dataset as a clean ES module."""
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    serialized = json.dumps(entries, ensure_ascii=False, separators=(",", ":"))
    module_content = (
        "// Auto-generated by scripts/build_vocab.py — 1,500 verified primary-school English words.\n"
        f"export const TOTAL_VOCABULARY_COUNT = {len(entries)};\n"
        f"export const VOCABULARY_ENTRIES = Object.freeze({serialized});\n"
    )
    OUTPUT_FILE.write_text(module_content, encoding="utf-8")


def main() -> int:
    by_category = load_deduplicated_by_category()
    for cat in CATEGORY_ORDER:
        print(f"  - {cat:12s}: {len(by_category.get(cat, []))} unique words")

    selected_entries = select_balanced_words(by_category)
    write_vocabulary_module(selected_entries)
    print(f"Successfully wrote {len(selected_entries)} words to {OUTPUT_FILE}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
