import type { AppError, Withdrawal, WithdrawPayload } from "@/types/withdrawal";

class ApiError extends Error {
  constructor(
    public readonly appError: AppError,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.ok) {
    return res.json() as Promise<T>;
  }

  if (res.status === 409) {
    const appError: AppError = {
      code: "CONFLICT",
      message:
        "A withdrawal with this reference already exists. Check your withdrawal history.",
      retryable: false,
    };
    throw new ApiError(appError, appError.message);
  }

  if (res.status >= 500) {
    const appError: AppError = {
      code: "SERVER",
      message: "Server error. Please try again in a moment.",
      retryable: true,
    };
    throw new ApiError(appError, appError.message);
  }

  const appError: AppError = {
    code: "UNKNOWN",
    message: `Unexpected error (${res.status}). Please try again.`,
    retryable: false,
  };
  throw new ApiError(appError, appError.message);
}

export async function createWithdrawal(
  payload: WithdrawPayload,
): Promise<Withdrawal> {
  let res: Response;

  try {
    res = await fetch("/api/v1/withdrawals", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": payload.idempotency_key,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    const appError: AppError = {
      code: "NETWORK",
      message:
        "Network error. Check your connection and retry — your data is preserved.",
      retryable: true,
    };
    throw new ApiError(appError, appError.message);
  }

  return handleResponse<Withdrawal>(res);
}

export async function getWithdrawal(id: string): Promise<Withdrawal> {
  let res: Response;

  try {
    res = await fetch(`/api/v1/withdrawals/${encodeURIComponent(id)}`);
  } catch {
    const appError: AppError = {
      code: "NETWORK",
      message: "Network error while fetching withdrawal status.",
      retryable: true,
    };
    throw new ApiError(appError, appError.message);
  }

  return handleResponse<Withdrawal>(res);
}

export { ApiError };
