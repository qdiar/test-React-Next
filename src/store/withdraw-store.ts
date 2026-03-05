import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { ApiError, createWithdrawal, getWithdrawal } from "@/lib/api-client";
import { generateIdempotencyKey } from "@/lib/idempotency";
import type {
  AppError,
  Withdrawal,
  WithdrawPayload,
  WithdrawStatus,
} from "@/types/withdrawal";

const PERSIST_TTL_MS = 5 * 60 * 1000;

interface WithdrawState {
  status: WithdrawStatus;
  withdrawal: Withdrawal | null;
  error: AppError | null;

  _pendingPayload: Omit<WithdrawPayload, "idempotency_key"> | null;
  _idempotencyKey: string | null;
  _persistedAt: number | null;
}

interface WithdrawActions {
  submit: (payload: Omit<WithdrawPayload, "idempotency_key">) => Promise<void>;
  retry: () => Promise<void>;
  reset: () => void;
}

const initialState: WithdrawState = {
  status: "idle",
  withdrawal: null,
  error: null,
  _pendingPayload: null,
  _idempotencyKey: null,
  _persistedAt: null,
};

export const useWithdrawStore = create<WithdrawState & WithdrawActions>()(
  persist(
    (set, get) => ({
      ...initialState,

      submit: async (payload) => {
        if (get().status === "loading") return;

        const idempotencyKey = generateIdempotencyKey();

        set({
          status: "loading",
          error: null,
          _pendingPayload: payload,
          _idempotencyKey: idempotencyKey,
          _persistedAt: Date.now(),
        });

        await _executeWithdrawal({
          ...payload,
          idempotency_key: idempotencyKey,
        });
      },

      retry: async () => {
        const { _pendingPayload, _idempotencyKey, status } = get();
        if (status === "loading" || !_pendingPayload || !_idempotencyKey)
          return;

        set({ status: "loading", error: null, _persistedAt: Date.now() });

        await _executeWithdrawal({
          ..._pendingPayload,
          idempotency_key: _idempotencyKey,
        });
      },

      reset: () => set(initialState),
    }),
    {
      name: "withdraw-store",
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? sessionStorage
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            },
      ),
      partialize: (state) => ({
        status: state.status === "loading" ? "idle" : state.status,
        withdrawal: state.withdrawal,
        error: state.error,
        _pendingPayload: state._pendingPayload,
        _idempotencyKey: state._idempotencyKey,
        _persistedAt: state._persistedAt,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;

        const age = state._persistedAt
          ? Date.now() - state._persistedAt
          : Infinity;

        if (age > PERSIST_TTL_MS) {
          state.status = "idle";
          state.withdrawal = null;
          state.error = null;
          state._pendingPayload = null;
          state._idempotencyKey = null;
          state._persistedAt = null;
        }
      },
    },
  ),
);

async function _executeWithdrawal(payload: WithdrawPayload): Promise<void> {
  try {
    const created = await createWithdrawal(payload);

    let withdrawal = created;
    try {
      withdrawal = await getWithdrawal(created.id);
    } catch {}

    useWithdrawStore.setState({
      status: "success",
      withdrawal,
      _persistedAt: Date.now(),
    });
  } catch (err) {
    const appError =
      err instanceof ApiError
        ? err.appError
        : ({
            code: "UNKNOWN",
            message: "An unexpected error occurred.",
            retryable: false,
          } satisfies AppError);

    useWithdrawStore.setState({
      status: "error",
      error: appError,
      _persistedAt: Date.now(),
    });
  }
}
