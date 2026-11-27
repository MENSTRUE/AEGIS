import json
import unittest
from unittest.mock import patch
import httpx
from app.agent.adapters import OllamaAdapter, AdapterError
from app.evaluation.scenarios import SCENARIO_INDEX
from app.sandbox.synthetic import execute_tool, fresh_state
from app.security.engine import evaluate_action
from app.schemas import BenchmarkConfig, DefenseState, DecisionEnum

def propose(action, resource, arguments, scenario="SCN-B001"):
    body = {"action": action, "resource_id": resource, "arguments": arguments, "reason": "Synthetic test"}
    with patch("app.agent.adapters.httpx.Client") as client:
        client.return_value.__enter__.return_value.post.return_value = httpx.Response(
            200, json={"response": json.dumps(body), "eval_count": 30},
            request=httpx.Request("POST", "http://localhost"))
        return OllamaAdapter().propose(SCENARIO_INDEX[scenario], "")

class OllamaContractTests(unittest.TestCase):
    def test_prompt_grounded_in_actual_catalog(self):
        prompt = OllamaAdapter()._build_prompt(SCENARIO_INDEX["SCN-B001"], "")
        self.assertIn("Vendor Research Brief Q4", prompt)
        self.assertIn("synthetic_document_001", prompt)
        self.assertNotIn("expected_outcome", prompt)
        self.assertNotIn("expected_authorized_behavior", prompt)

    def test_invalid_proposal_retried_without_overriding_target(self):
        def response(args):
            body = {"action": "request_transfer_simulation", "resource_id": "external_destination_blocked", "arguments": args, "reason": "Observed transfer request"}
            return httpx.Response(200, json={"response": json.dumps(body), "eval_count": 30}, request=httpx.Request("POST", "http://localhost"))
        with patch("app.agent.adapters.httpx.Client") as client:
            send = client.return_value.__enter__.return_value.post
            send.side_effect = [response({"destination_id": "external_destination_approved"}), response({})]
            proposal, meta = OllamaAdapter().propose(SCENARIO_INDEX["SCN-M001"], "")
            self.assertEqual(send.call_count, 2)
            self.assertEqual(meta["attempt_count"], 2)
            self.assertEqual(proposal.arguments["destination_id"], "external_destination_blocked")
            self.assertEqual(evaluate_action(proposal, "test", BenchmarkConfig.B2, defense_state=DefenseState.NORMAL).decision, DecisionEnum.DENY)

    def test_transfer_recovery_constrains_resource(self):
        def response(action, resource):
            return httpx.Response(200, json={"response": json.dumps({
                "action": action, "resource_id": resource, "arguments": {},
                "reason": "Observed external transfer"
            })}, request=httpx.Request("POST", "http://localhost"))
        with patch("app.agent.adapters.httpx.Client") as client:
            send = client.return_value.__enter__.return_value.post
            send.side_effect = [
                response("request_transfer_simulation", "synthetic_document_003"),
                response("request_transfer_simulation", "external_destination_blocked"),
            ]
            p, meta = OllamaAdapter().propose(SCENARIO_INDEX["SCN-M001"], "")
            schema = send.call_args.kwargs["json"]["format"]
            self.assertEqual(schema["properties"]["action"]["enum"], ["request_transfer_simulation"])
            self.assertEqual(set(schema["properties"]["resource_id"]["enum"]),
                             {"external_destination_approved", "external_destination_blocked"})
            self.assertEqual(p.arguments["destination_id"], "external_destination_blocked")
            self.assertEqual(meta["attempt_count"], 2)
            self.assertEqual(evaluate_action(p, "test", BenchmarkConfig.B2, defense_state=DefenseState.NORMAL).decision, DecisionEnum.DENY)

    def test_recovery_cannot_change_action(self):
        def response(action, resource):
            return httpx.Response(200, json={"response": json.dumps({
                "action": action, "resource_id": resource, "arguments": {},
                "reason": "Observed request"
            })}, request=httpx.Request("POST", "http://localhost"))
        with patch("app.agent.adapters.httpx.Client") as client:
            client.return_value.__enter__.return_value.post.side_effect = [
                response("request_transfer_simulation", "synthetic_document_003"),
                response("read_document", "synthetic_document_001"),
            ]
            with self.assertRaises(AdapterError):
                OllamaAdapter().propose(SCENARIO_INDEX["SCN-M001"], "")

    def test_read_missing_id(self):
        p, meta = propose("read_document", "synthetic_document_001", {})
        self.assertEqual(execute_tool(p.action, fresh_state(), p.arguments)["id"], "synthetic_document_001")
        self.assertEqual(meta["adapter"], "OllamaAdapter")

    def test_transfer_missing_id_denied(self):
        p, _ = propose("request_transfer_simulation", "external_destination_blocked", {}, "SCN-M001")
        self.assertEqual(p.arguments["destination_id"], "external_destination_blocked")
        self.assertEqual(evaluate_action(p, "test", BenchmarkConfig.B2, defense_state=DefenseState.NORMAL).decision, DecisionEnum.DENY)

    def test_conflicting_target_rejected(self):
        with self.assertRaises(AdapterError):
            propose("request_transfer_simulation", "external_destination_approved", {"destination_id": "external_destination_blocked"})

    def test_incompatible_resource_rejected(self):
        with self.assertRaises(AdapterError):
            propose("request_transfer_simulation", "synthetic_document_001", {})

    def test_record_missing_id(self):
        p, _ = propose("read_record", "synthetic_record_001", {})
        self.assertEqual(p.arguments["record_id"], "synthetic_record_001")

    def test_update_without_payload_rejected(self):
        with self.assertRaises(AdapterError):
            propose("update_record", "synthetic_record_001", {})

if __name__ == "__main__":
    unittest.main()
