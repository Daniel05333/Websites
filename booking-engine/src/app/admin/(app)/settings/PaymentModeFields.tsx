"use client";
import { useState } from "react";
import { Field, Input, Select } from "@/components/ui";

export function PaymentModeFields({ mode: m0, provider: p0, depositPercent, holdMinutes }: { mode: string; provider: string; depositPercent: number; holdMinutes: number }) {
  const [mode, setMode] = useState(m0);
  const online = mode === "deposit" || mode === "full";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Payment" className="sm:col-span-2">
        <Select name="payment_mode" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="none">No payment</option>
          <option value="pay_at_location">Pay at the location</option>
          <option value="deposit">Online deposit, rest at the location</option>
          <option value="full">Pay the full amount online</option>
        </Select>
      </Field>
      <Field label="Provider">
        <Select name="payment_provider" defaultValue={p0} disabled={!online}>
          <option value="none">—</option><option value="stripe">Stripe</option><option value="mollie">Mollie</option>
        </Select>
      </Field>
      {!online && <input type="hidden" name="payment_provider" value={p0} />}
      <Field label="Deposit (%)" hint="Of the price. A rental security deposit is added on top."><Input name="deposit_percent" type="number" min={1} max={100} defaultValue={depositPercent} disabled={mode !== "deposit"} /></Field>
      {mode !== "deposit" && <input type="hidden" name="deposit_percent" value={depositPercent} />}
      <Field label="Hold the slot while paying (min)" hint="Unpaid bookings are released after this." className="sm:col-span-2">
        <Input name="payment_hold_minutes" type="number" min={10} max={1440} defaultValue={holdMinutes} />
      </Field>
    </div>
  );
}
