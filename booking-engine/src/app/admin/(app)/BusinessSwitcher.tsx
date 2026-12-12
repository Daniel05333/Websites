"use client";
import { switchBusinessAction } from "../actions";

export function BusinessSwitcher({ current, options }: { current: string; options: { business_id: string; name: string }[] }) {
  return (
    <form action={switchBusinessAction} className="min-w-0 flex-1">
      <select name="businessId" defaultValue={current} aria-label="Switch business" onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="w-full truncate rounded-md bg-transparent py-1 text-sm font-semibold text-zinc-900 focus:outline-none">
        {options.map((m) => <option key={m.business_id} value={m.business_id}>{m.name}</option>)}
      </select>
    </form>
  );
}
