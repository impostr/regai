"""Benchmark metric helpers."""
from typing import Any


def precision_recall_f1(tp: int, fp: int, fn: int) -> dict[str, float]:
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall    = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1        = (2 * precision * recall / (precision + recall)
                 if (precision + recall) > 0 else 0.0)
    return {"precision": round(precision, 4), "recall": round(recall, 4), "f1": round(f1, 4)}


def rouge_1(reference: str, hypothesis: str) -> float:
    ref_tokens  = set(reference.lower().split())
    hyp_tokens  = set(hypothesis.lower().split())
    overlap     = ref_tokens & hyp_tokens
    if not ref_tokens:
        return 0.0
    return len(overlap) / len(ref_tokens)
