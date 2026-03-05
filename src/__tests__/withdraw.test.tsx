import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { server } from "@/mocks/server";
import { errorHandlers, MOCK_WITHDRAWAL } from "@/mocks/handlers";
import { useWithdrawStore } from "@/store/withdraw-store";
import { WithdrawPage } from "@/components/withdraw/withdraw-page";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  useWithdrawStore.setState({
    status: "idle",
    withdrawal: null,
    error: null,
    _pendingPayload: null,
    _idempotencyKey: null,
  });
});
afterAll(() => server.close());

async function fillAndSubmitForm(
  user: ReturnType<typeof userEvent.setup>,
  { amount = "1.5", destination = "0xABCDEF1234567890" } = {},
) {
  await user.type(screen.getByLabelText(/amount/i), amount);
  await user.type(screen.getByLabelText(/destination/i), destination);
  await user.click(
    screen.getByLabelText(/i confirm this withdrawal is correct/i),
  );
  await user.click(screen.getByRole("button", { name: /withdraw/i }));
}

describe("Withdraw flow — happy path", () => {
  it("submits the form and shows the created withdrawal", async () => {
    const user = userEvent.setup();
    render(<WithdrawPage />);

    await fillAndSubmitForm(user);
    await waitFor(() => {
      expect(screen.getByRole("status", { hidden: false })).toBeInTheDocument();
    });

    expect(screen.getByText(/withdrawal submitted/i)).toBeInTheDocument();
    expect(screen.getByText(MOCK_WITHDRAWAL.id)).toBeInTheDocument();
    expect(screen.getByText(MOCK_WITHDRAWAL.destination)).toBeInTheDocument();
  });
});

describe("Withdraw flow — API error", () => {
  it("shows a user-friendly error message on 500 response", async () => {
    server.use(errorHandlers.serverError);

    const user = userEvent.setup();
    render(<WithdrawPage />);

    await fillAndSubmitForm(user);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    expect(screen.getByText(/withdrawal failed/i)).toBeInTheDocument();
    expect(screen.getByText(/server error/i)).toBeInTheDocument();
  });

  it("shows a specific message for 409 Conflict", async () => {
    server.use(errorHandlers.conflictError);

    const user = userEvent.setup();
    render(<WithdrawPage />);

    await fillAndSubmitForm(user);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    expect(screen.getByText(/already exists/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /retry/i }),
    ).not.toBeInTheDocument();
  });
});

describe("Withdraw flow — double submit protection", () => {
  it("disables the submit button while a request is in flight", async () => {
    let resolveRequest!: (value: Response) => void;
    const pendingPromise = new Promise<Response>((res) => {
      resolveRequest = res;
    });

    server.use(http.post("/api/v1/withdrawals", () => pendingPromise));

    const user = userEvent.setup();
    render(<WithdrawPage />);

    await user.type(screen.getByLabelText(/amount/i), "1.5");
    await user.type(screen.getByLabelText(/destination/i), "0xABC");
    await user.click(
      screen.getByLabelText(/i confirm this withdrawal is correct/i),
    );

    const submitBtn = screen.getByRole("button", { name: /withdraw/i });
    await user.click(submitBtn);

    expect(screen.getByRole("button", { name: /processing/i })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /processing/i }));

    expect(useWithdrawStore.getState().status).toBe("loading");

    resolveRequest(
      new Response(JSON.stringify(MOCK_WITHDRAWAL), { status: 201 }),
    );
  });
});

describe("Withdraw flow — retry preserves data", () => {
  it("retries with the same idempotency key on network error", async () => {
    const submittedBodies: unknown[] = [];

    let callCount = 0;
    server.use(
      http.post("/api/v1/withdrawals", async ({ request }) => {
        submittedBodies.push(await request.json());
        callCount++;
        if (callCount === 1) return HttpResponse.error();
        return HttpResponse.json(MOCK_WITHDRAWAL, { status: 201 });
      }),
    );

    const user = userEvent.setup();
    render(<WithdrawPage />);

    await fillAndSubmitForm(user);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    const retryBtn = screen.getByRole("button", { name: /retry/i });
    await user.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByText(/withdrawal submitted/i)).toBeInTheDocument();
    });

    expect(submittedBodies).toHaveLength(2);
    const [first, second] = submittedBodies as Array<{
      idempotency_key: string;
    }>;
    expect(first.idempotency_key).toBe(second.idempotency_key);
  });
});

describe("Withdraw flow — network error", () => {
  it("shows a network error message with retry option", async () => {
    server.use(errorHandlers.networkError);

    const user = userEvent.setup();
    render(<WithdrawPage />);

    await fillAndSubmitForm(user);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    expect(screen.getByText(/network error/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /retry/i })).toBeInTheDocument();
  });
});

describe("Withdraw flow — reset after success", () => {
  it("returns to the form when user clicks 'Make another withdrawal'", async () => {
    const user = userEvent.setup();
    render(<WithdrawPage />);

    await fillAndSubmitForm(user);

    await waitFor(() => {
      expect(screen.getByText(/withdrawal submitted/i)).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: /make another withdrawal/i }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /withdraw/i }),
      ).toBeInTheDocument();
    });

    expect(useWithdrawStore.getState().status).toBe("idle");
    expect(useWithdrawStore.getState().withdrawal).toBeNull();
  });
});

describe("Withdraw flow — form validation", () => {
  it("disables submit button when required fields are empty", async () => {
    render(<WithdrawPage />);

    const submitBtn = screen.getByRole("button", { name: /withdraw/i });

    expect(submitBtn).toBeDisabled();
  });

  it("shows validation error for invalid amount", async () => {
    const user = userEvent.setup();
    render(<WithdrawPage />);

    // Type zero amount
    const amountInput = screen.getByLabelText(/amount/i);
    await user.type(amountInput, "0");
    await user.tab();

    await waitFor(() => {
      expect(screen.getByText(/must be greater than 0/i)).toBeInTheDocument();
    });
  });
});

describe("Withdraw flow — error recovery with start over", () => {
  it("resets to idle when clicking 'Start over' from error state", async () => {
    server.use(errorHandlers.conflictError);

    const user = userEvent.setup();
    render(<WithdrawPage />);

    await fillAndSubmitForm(user);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /start over/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /withdraw/i }),
      ).toBeInTheDocument();
    });

    expect(useWithdrawStore.getState().status).toBe("idle");
    expect(useWithdrawStore.getState().error).toBeNull();
  });
});
