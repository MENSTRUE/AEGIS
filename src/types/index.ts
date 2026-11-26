export type DefenseMode = "Observe" | "Investigate" | "Restrict" | "Contain" | "Recover";
export type Decision = "Allow" | "Inspect" | "Require Approval" | "Deny" | "Contain";

export interface SecurityPolicy {
  id: string;
  name: string;
  description: string;
  agent: string;
  resource: string;
  action: string;
  decision: Decision;
  enabled: boolean;
  priority: number;
}

export interface ApprovalRequest {
  id: string;
  agent: string;
  mission: string;
  action: string;
  target: string;
  risk: "Low" | "Medium" | "High";
  reason: string;
  policy: string;
  status: "Pending" | "Approved" | "Rejected" | "Expired" | "Executed" | "Cancelled";
  time: string;
}

export interface SecurityEvent {
  id: string;
  time: string;
  agent: string;
  tool: string;
  summary: string;
  severity: "Info" | "Low" | "Medium" | "High" | "Critical";
  decision: Decision;
  result: string;
  session: string;
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  risk: string;
  mode: DefenseMode;
  baseline: string[];
  protected: string[];
  baselineOutcome: string;
  protectedOutcome: string;
  blocked: number;
}
