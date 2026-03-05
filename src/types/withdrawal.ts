export type WithdrawalStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed";

export interface Withdrawal {
  id: string;
  amount: number;
  destination: string;
  status: WithdrawalStatus;
  idempotency_key: string;
  created_at: string;
  updated_at: string;
}

export interface WithdrawPayload {
  amount: number;
  destination: string;
  idempotency_key: string;
}

export interface WithdrawFormValues {
  amount: string;
  destination: string;
  confirm: boolean;
}

export type WithdrawStatus = "idle" | "loading" | "success" | "error";

export interface AppError {
  code: "CONFLICT" | "NETWORK" | "SERVER" | "UNKNOWN";
  message: string;
  retryable: boolean;
}
