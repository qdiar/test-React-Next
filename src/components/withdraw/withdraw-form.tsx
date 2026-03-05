"use client";

import { useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useWithdrawStore } from "@/store/withdraw-store";

const schema = z.object({
  amount: z
    .string()
    .min(1, "Amount is required")
    .refine((v) => !isNaN(Number(v)) && Number(v) > 0, {
      message: "Amount must be greater than 0",
    }),
  destination: z.string().min(1, "Destination address is required").trim(),
  confirm: z.boolean().refine((v) => v === true, {
    message: "You must confirm the withdrawal",
  }),
});

type FormValues = z.infer<typeof schema>;

export function WithdrawForm() {
  const status = useWithdrawStore((s) => s.status);
  const submit = useWithdrawStore((s) => s.submit);

  const isLoading = status === "loading";

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: {
      amount: "",
      destination: "",
      confirm: false,
    },
  });

  const onSubmit = useCallback(
    (values: FormValues) => {
      if (isLoading) return;
      submit({
        amount: Number(values.amount),
        destination: values.destination.trim(),
      });
    },
    [isLoading, submit],
  );

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-label="Withdrawal form"
      className="flex flex-col gap-6"
    >
      <Input
        id="amount"
        label="Amount"
        type="number"
        inputMode="decimal"
        step="any"
        min="0"
        placeholder="0.00"
        disabled={isLoading}
        error={errors.amount?.message}
        {...register("amount")}
      />

      <Input
        id="destination"
        label="Destination"
        type="text"
        placeholder="0x... or wallet address"
        autoComplete="off"
        spellCheck={false}
        disabled={isLoading}
        error={errors.destination?.message}
        {...register("destination")}
      />

      <div className="h-px bg-surface-border" />

      <Checkbox
        id="confirm"
        label="I confirm this withdrawal is correct and irreversible"
        disabled={isLoading}
        error={errors.confirm?.message}
        {...register("confirm")}
      />

      <Button
        type="submit"
        loading={isLoading}
        disabled={!isValid || isLoading}
        className="mt-1 w-full"
        aria-label={isLoading ? "Processing withdrawal…" : "Submit withdrawal"}
      >
        {isLoading ? "Processing…" : "Withdraw"}
      </Button>
    </form>
  );
}
