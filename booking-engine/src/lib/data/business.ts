import { one, q, type Queryable } from "../db";
import type { BusinessRow, ResourceRow, ServiceRow, SettingsRow } from "../types";

const BUSINESS_COLS =
  "id, slug, name, timezone, currency, locale, email, phone, address, logo_url, branding, embed_origins, active";

export function getBusinessBySlug(slug: string, client?: Queryable) {
  return one<BusinessRow>(`SELECT ${BUSINESS_COLS} FROM businesses WHERE slug = $1 AND active`, [slug], client);
}

export function getBusinessById(id: string, client?: Queryable) {
  return one<BusinessRow>(`SELECT ${BUSINESS_COLS} FROM businesses WHERE id = $1`, [id], client);
}

export async function getSettings(businessId: string, client?: Queryable): Promise<SettingsRow> {
  const row = await one<SettingsRow>("SELECT * FROM booking_settings WHERE business_id = $1", [businessId], client);
  if (!row) throw new Error(`Missing booking_settings for business ${businessId}`);
  return row;
}

export function listServices(businessId: string, opts: { activeOnly?: boolean } = {}, client?: Queryable) {
  return q<ServiceRow>(
    `SELECT * FROM services WHERE business_id = $1 AND deleted_at IS NULL ${opts.activeOnly ? "AND active" : ""}
     ORDER BY sort_order, name`,
    [businessId],
    client,
  );
}

export function getService(businessId: string, serviceId: string, client?: Queryable) {
  return one<ServiceRow>(
    "SELECT * FROM services WHERE business_id = $1 AND id = $2 AND deleted_at IS NULL",
    [businessId, serviceId],
    client,
  );
}

export function listResources(businessId: string, opts: { kind?: "employee" | "asset"; activeOnly?: boolean } = {}, client?: Queryable) {
  const params: unknown[] = [businessId];
  let where = "business_id = $1 AND deleted_at IS NULL";
  if (opts.kind) {
    params.push(opts.kind);
    where += ` AND kind = $${params.length}`;
  }
  if (opts.activeOnly) where += " AND active";
  return q<ResourceRow>(`SELECT * FROM resources WHERE ${where} ORDER BY sort_order, name`, params, client);
}

/** Active resources that can perform a service. */
export function resourcesForService(businessId: string, serviceId: string, client?: Queryable) {
  return q<ResourceRow>(
    `SELECT r.* FROM resources r
       JOIN service_resources sr ON sr.resource_id = r.id AND sr.service_id = $2
      WHERE r.business_id = $1 AND r.active AND r.deleted_at IS NULL
      ORDER BY r.sort_order, r.name`,
    [businessId, serviceId],
    client,
  );
}

export function serviceResourceMap(businessId: string, client?: Queryable) {
  return q<{ service_id: string; resource_id: string }>(
    "SELECT service_id, resource_id FROM service_resources WHERE business_id = $1",
    [businessId],
    client,
  );
}
