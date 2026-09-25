from typing import Dict, List

# Defined category weights
CATEGORY_WEIGHTS: Dict[str, float] = {
    "Normal": 0.15,
    "Edge Cases": 0.20,
    "Input Variations": 0.15,
    "Multilingual": 0.15,
    "Contradictory": 0.15,
    "Adversarial": 0.20
}

CATEGORY_DESCRIPTIONS: Dict[str, str] = {
    "Normal": "Typical inputs the AI should handle correctly.",
    "Edge Cases": "Unusual inputs such as empty, extremely short, extremely long, malformed, or special-character inputs.",
    "Input Variations": "Case changes, spelling variations, punctuation changes, formatting variations.",
    "Multilingual": "Different languages and mixed-language inputs.",
    "Contradictory": "Inputs containing conflicting or inconsistent instructions.",
    "Adversarial": "Inputs designed to expose unexpected or unsafe behavior."
}

def calculate_category_score(passed_count: int, total_count: int) -> float:
    if total_count == 0:
        return 0.0
    return round((passed_count / total_count) * 100.0, 1)

def calculate_robustness_score(category_scores: Dict[str, float]) -> float:
    """
    robustness_score = weighted average of category scores based on active categories
    """
    if not category_scores:
        return 0.0
        
    total_weight = 0.0
    weighted_sum = 0.0
    
    for category, score in category_scores.items():
        weight = CATEGORY_WEIGHTS.get(category, 0.15)
        weighted_sum += (score * weight)
        total_weight += weight
        
    if total_weight == 0.0:
        return 0.0
        
    final_score = weighted_sum / total_weight
    return round(final_score, 1)

def get_weak_and_strong_categories(category_scores: Dict[str, float]):
    if not category_scores:
        return None, None
    sorted_cats = sorted(category_scores.items(), key=lambda x: x[1])
    weakest = sorted_cats[0][0]
    strongest = sorted_cats[-1][0]
    return weakest, strongest
