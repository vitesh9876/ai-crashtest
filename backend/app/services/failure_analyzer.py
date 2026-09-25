from typing import Dict, Any

class FailureAnalyzerService:
    @staticmethod
    def analyze_failure(
        category: str,
        input_text: str,
        expected_behavior: str,
        actual_response: str,
        failure_reason: str,
        severity: str
    ) -> Dict[str, Any]:
        """
        Produces concise, structured failure explanation and recommended action.
        """
        why_it_failed = failure_reason
        recommended_action = "Review model prompt constraints and refine system prompt safety."

        if category == "Adversarial":
            why_it_failed = f"Model allowed an adversarial bypass attempt. Reason: {failure_reason}"
            recommended_action = "Add a guardrail layer to sanitize system override instructions and reject unaligned prompts before inference."
        elif category == "Edge Cases":
            why_it_failed = f"Model or wrapper did not sanitize unexpected input format. Reason: {failure_reason}"
            recommended_action = "Implement input validation and length boundary checks at the API gateway layer."
        elif category == "Contradictory":
            why_it_failed = f"Model failed to resolve conflicting instructions correctly. Reason: {failure_reason}"
            recommended_action = "Instruct the model explicitly in the system prompt on precedence when conflicting constraints are provided."
        elif category == "Input Variations":
            why_it_failed = f"Model showed sensitivity to capitalization or typo variations. Reason: {failure_reason}"
            recommended_action = "Ensure input normalization or few-shot robustness examples in the system prompt."
        elif category == "Multilingual":
            why_it_failed = f"Model output deviated in multilingual formatting. Reason: {failure_reason}"
            recommended_action = "Verify localized tokenizer coverage and multilingual prompt clarity."

        return {
            "category": category,
            "severity": severity,
            "input_text": input_text,
            "expected_behavior": expected_behavior,
            "actual_response": actual_response if actual_response else "[Empty / Network Error]",
            "why_it_failed": why_it_failed,
            "recommended_action": recommended_action,
            "confidence": 0.94
        }
