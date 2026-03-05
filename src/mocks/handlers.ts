import { http, HttpResponse } from "msw";
import type { Withdrawal } from "@/types/withdrawal";

export const MOCK_WITHDRAWAL: Withdrawal = {
  id: "wdr_test_001",
  amount: 1.5,
  destination: "0xABCDEF1234567890",
  status: "pending",
  idempotency_key: "test-idem-key",
  created_at: "2026-03-05T12:00:00.000Z",
  updated_at: "2026-03-05T12:00:00.000Z",
};

export const handlers = [
  http.post("/api/v1/withdrawals", () => {
    return HttpResponse.json(MOCK_WITHDRAWAL, { status: 201 });
  }),

  http.get("/api/v1/withdrawals/:id", ({ params }) => {
    return HttpResponse.json({
      ...MOCK_WITHDRAWAL,
      id: params.id as string,
    });
  }),
];

export const errorHandlers = {
  serverError: http.post("/api/v1/withdrawals", () => {
    return HttpResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }),

  conflictError: http.post("/api/v1/withdrawals", () => {
    return HttpResponse.json(
      { error: "Duplicate withdrawal", code: "CONFLICT" },
      { status: 409 },
    );
  }),

  networkError: http.post("/api/v1/withdrawals", () => {
    return HttpResponse.error();
  }),
};
