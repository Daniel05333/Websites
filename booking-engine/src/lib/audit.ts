import { q, type Queryable } from "./db";

export async function audit(
  entry: { businessId: string | null; userId: string | null; action: string; entity: string; entityId?: string | null; data?: unknown; ip?: string | null },
  client?: Queryable,
) {
  await q(
    `INSERT INTO audit_log(business_id, user_id, action, entity, entity_id, data, ip) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [entry.businessId, entry.userId, entry.action, entry.entity, entry.entityId ?? null, JSON.stringify(entry.data ?? {}), entry.ip ?? null],
    client,
  );
}
