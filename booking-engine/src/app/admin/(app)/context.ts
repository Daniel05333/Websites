import "server-only";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth/session";
import { getBusinessById, getSettings } from "@/lib/data/business";
import type { Role } from "@/lib/types";

export async function adminContext(roles?: Role[]) {
  const member = await requireMember();
  // pages a role may not see simply send it back to the overview
  if (roles && !roles.includes(member.role)) redirect("/admin");
  const [business, settings] = await Promise.all([getBusinessById(member.businessId), getSettings(member.businessId)]);
  return { member, business: business!, settings };
}

export type SP = Record<string, string | string[] | undefined>;
export const param = (sp: SP, k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
