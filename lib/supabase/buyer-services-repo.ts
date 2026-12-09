import { createAdminClient } from "@/lib/supabase/admin";
import {
  getActiveFulfillmentRequestForVendor,
  listAssignmentsForRequest,
  updateAssignmentResponse,
} from "@/lib/supabase/service-dispatch-repo";

export interface BuyerServiceRequest {
  id: string;
  customerId: string;
  category: string;
  service: string;
  location: string;
  status: "pending" | "matched" | "in_progress" | "completed" | "cancelled" | "expired";
  providerId: string | null;
  vehicleId: string | null;
  acceptedAt: Date | null;
  arrivedAt: Date | null;
  startedAt: Date | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
  cancelledBy: string | null;
  cancellationReason: string | null;
  buyerContactPhone: string;
  buyerContactName: string;
  destinationLat: number | null;
  destinationLng: number | null;
  providerLat: number | null;
  providerLng: number | null;
  providerLocationUpdatedAt: Date | null;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BuyerProviderRating {
  id: string;
  customerId: string;
  providerId: string;
  stars: number;
  createdAt: Date;
  updatedAt: Date;
}

type BuyerServiceRequestRow = {
  id: string;
  customer_id: string;
  category: string;
  service: string;
  location: string;
  status: "pending" | "matched" | "in_progress" | "completed" | "cancelled" | "expired";
  provider_id: string | null;
  vehicle_id: string | null;
  accepted_at: string | null;
  arrived_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  cancelled_by: string | null;
  cancellation_reason: string | null;
  buyer_contact_phone: string | null;
  buyer_contact_name: string | null;
  destination_lat: number | null;
  destination_lng: number | null;
  provider_lat: number | null;
  provider_lng: number | null;
  provider_location_updated_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type BuyerProviderRatingRow = {
  id: string;
  customer_id: string;
  provider_id: string;
  stars: number;
  created_at: string;
  updated_at: string;
};

export type BuyerServiceRequestInsert = Omit<
  BuyerServiceRequest,
  | "id"
  | "createdAt"
  | "updatedAt"
  | "status"
  | "providerId"
  | "vehicleId"
  | "acceptedAt"
  | "arrivedAt"
  | "startedAt"
  | "completedAt"
  | "cancelledAt"
  | "cancelledBy"
  | "cancellationReason"
  | "buyerContactPhone"
  | "buyerContactName"
  | "destinationLat"
  | "destinationLng"
  | "providerLat"
  | "providerLng"
  | "providerLocationUpdatedAt"
  | "notes"
> & {
  id?: string;
  status?: BuyerServiceRequest["status"];
  vehicleId?: string | null;
  buyerContactPhone: string;
  buyerContactName: string;
  destinationLat?: number | null;
  destinationLng?: number | null;
  notes?: string;
};

export type BuyerProviderRatingUpsert = Omit<BuyerProviderRating, "id" | "createdAt" | "updatedAt"> & { id?: string };

export const OPEN_BUYER_SERVICE_STATUSES: BuyerServiceRequest["status"][] = [
  "pending",
  "matched",
  "in_progress",
];

export const ACTIVE_BUYER_SERVICE_EXISTS_CODE = "ACTIVE_REQUEST_EXISTS";

export const ACTIVE_BUYER_SERVICE_EXISTS_MESSAGE =
  "You already have a service in progress. Finish or cancel it before booking another.";

export class ActiveBuyerServiceExistsError extends Error {
  readonly code = ACTIVE_BUYER_SERVICE_EXISTS_CODE;
  readonly requestId: string;

  constructor(requestId: string) {
    super(ACTIVE_BUYER_SERVICE_EXISTS_MESSAGE);
    this.name = "ActiveBuyerServiceExistsError";
    this.requestId = requestId;
  }
}

export function isOpenBuyerServiceStatus(status: string): boolean {
  return OPEN_BUYER_SERVICE_STATUSES.includes(status as BuyerServiceRequest["status"]);
}

function rowToBuyerServiceRequest(row: BuyerServiceRequestRow): BuyerServiceRequest {
  return {
    id: row.id,
    customerId: row.customer_id,
    category: row.category,
    service: row.service,
    location: row.location,
    status: row.status,
    providerId: row.provider_id ?? null,
    vehicleId: row.vehicle_id ?? null,
    acceptedAt: row.accepted_at ? new Date(row.accepted_at) : null,
    arrivedAt: row.arrived_at ? new Date(row.arrived_at) : null,
    startedAt: row.started_at ? new Date(row.started_at) : null,
    completedAt: row.completed_at ? new Date(row.completed_at) : null,
    cancelledAt: row.cancelled_at ? new Date(row.cancelled_at) : null,
    cancelledBy: row.cancelled_by ?? null,
    cancellationReason: row.cancellation_reason ?? null,
    buyerContactPhone: row.buyer_contact_phone ?? "",
    buyerContactName: row.buyer_contact_name ?? "",
    destinationLat: row.destination_lat ?? null,
    destinationLng: row.destination_lng ?? null,
    providerLat: row.provider_lat ?? null,
    providerLng: row.provider_lng ?? null,
    providerLocationUpdatedAt: row.provider_location_updated_at ? new Date(row.provider_location_updated_at) : null,
    notes: row.notes ?? "",
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export function serializeBuyerServiceRequest(request: BuyerServiceRequest) {
  return {
    ...request,
    notes: request.notes ?? "",
    acceptedAt: request.acceptedAt?.toISOString() ?? null,
    arrivedAt: request.arrivedAt?.toISOString() ?? null,
    startedAt: request.startedAt?.toISOString() ?? null,
    completedAt: request.completedAt?.toISOString() ?? null,
    cancelledAt: request.cancelledAt?.toISOString() ?? null,
    cancelledBy: request.cancelledBy ?? null,
    cancellationReason: request.cancellationReason ?? null,
    providerLocationUpdatedAt: request.providerLocationUpdatedAt?.toISOString() ?? null,
    createdAt: request.createdAt.toISOString(),
    updatedAt: request.updatedAt.toISOString(),
  };
}

function rowToBuyerProviderRating(row: BuyerProviderRatingRow): BuyerProviderRating {
  return {
    id: row.id,
    customerId: row.customer_id,
    providerId: row.provider_id,
    stars: row.stars,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export async function findOpenBuyerServiceRequest(
  customerId: string,
  exceptId?: string,
): Promise<BuyerServiceRequest | null> {
  const id = customerId.trim();
  if (!id) return null;
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("buyer_service_requests")
    .select("*")
    .eq("customer_id", id)
    .in("status", OPEN_BUYER_SERVICE_STATUSES)
    .order("created_at", { ascending: false })
    .limit(8);
  if (error) {
    throw new Error(`Supabase find open buyer service request failed: ${error.message}`);
  }
  const except = exceptId?.trim() || "";
  const row = ((data as BuyerServiceRequestRow[] | null) ?? []).find((item) => item.id !== except);
  return row ? rowToBuyerServiceRequest(row) : null;
}

export async function listBuyerServiceRequests(customerId: string): Promise<BuyerServiceRequest[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("buyer_service_requests")
    .select("*")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });
  if (error) {
    throw new Error(`Supabase list buyer service requests failed: ${error.message}`);
  }
  return (data as BuyerServiceRequestRow[] | null)?.map(rowToBuyerServiceRequest) ?? [];
}

export async function listAllBuyerServiceRequests(): Promise<BuyerServiceRequest[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("buyer_service_requests")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    throw new Error(`Supabase list all buyer service requests failed: ${error.message}`);
  }
  return (data as BuyerServiceRequestRow[] | null)?.map(rowToBuyerServiceRequest) ?? [];
}

/**
 * Vendor-facing list: own jobs + open pending queue only, capped.
 * Avoids full-table scans from duty/history polling.
 */
export async function listVendorScopedBuyerServiceRequests(
  vendorId: string,
  limit = 80,
): Promise<BuyerServiceRequest[]> {
  const id = vendorId.trim();
  if (!id) return [];
  const supabase = createAdminClient();
  const capped = Math.min(Math.max(limit, 1), 200);
  const { data, error } = await supabase
    .from("buyer_service_requests")
    .select("*")
    .or(`provider_id.eq.${id},status.eq.pending`)
    .order("created_at", { ascending: false })
    .limit(capped);
  if (error) {
    throw new Error(`Supabase list vendor-scoped buyer service requests failed: ${error.message}`);
  }
  return (data as BuyerServiceRequestRow[] | null)?.map(rowToBuyerServiceRequest) ?? [];
}

export async function insertBuyerServiceRequest(request: BuyerServiceRequestInsert): Promise<BuyerServiceRequest> {
  const nextStatus = request.status ?? "pending";
  if (isOpenBuyerServiceStatus(nextStatus)) {
    const open = await findOpenBuyerServiceRequest(request.customerId);
    if (open) {
      throw new ActiveBuyerServiceExistsError(open.id);
    }
  }
  const supabase = createAdminClient();
  const id = request.id ?? Date.now().toString();
  const row: Record<string, unknown> = {
    id,
    customer_id: request.customerId,
    category: request.category,
    service: request.service,
    location: request.location,
    status: nextStatus,
    buyer_contact_phone: request.buyerContactPhone,
    buyer_contact_name: request.buyerContactName,
  };
  if (request.notes !== undefined) {
    row.notes = request.notes.trim();
  }
  if (request.vehicleId) {
    row.vehicle_id = request.vehicleId;
  }
  if (request.destinationLat != null && request.destinationLng != null) {
    row.destination_lat = request.destinationLat;
    row.destination_lng = request.destinationLng;
  }
  const { data, error } = await supabase.from("buyer_service_requests").insert(row).select("*").single();
  if (error) {
    if (error.code === "23505") {
      const open = await findOpenBuyerServiceRequest(request.customerId);
      if (open) {
        throw new ActiveBuyerServiceExistsError(open.id);
      }
    }
    throw new Error(`Supabase insert buyer service request failed: ${error.message}`);
  }
  return rowToBuyerServiceRequest(data as BuyerServiceRequestRow);
}

export async function getBuyerServiceRequestByIdForCustomer(
  id: string,
  customerId: string,
): Promise<BuyerServiceRequest | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("buyer_service_requests")
    .select("*")
    .eq("id", id)
    .eq("customer_id", customerId)
    .maybeSingle();
  if (error) {
    throw new Error(`Supabase get buyer service request failed: ${error.message}`);
  }
  if (!data) return null;
  return rowToBuyerServiceRequest(data as BuyerServiceRequestRow);
}

export async function getBuyerServiceRequestById(id: string): Promise<BuyerServiceRequest | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.from("buyer_service_requests").select("*").eq("id", id).maybeSingle();
  if (error) {
    throw new Error(`Supabase get buyer service request by id failed: ${error.message}`);
  }
  if (!data) return null;
  return rowToBuyerServiceRequest(data as BuyerServiceRequestRow);
}

export async function updateBuyerServiceRequestProviderLocation(
  id: string,
  lat: number,
  lng: number,
): Promise<BuyerServiceRequest | null> {
  const supabase = createAdminClient();
  const existing = await getBuyerServiceRequestById(id);
  if (!existing) return null;

  // Skip no-op GPS writes — frequent tiny updates were a Disk IO hot path.
  const prevLat = existing.providerLat;
  const prevLng = existing.providerLng;
  if (
    prevLat != null &&
    prevLng != null &&
    Math.abs(prevLat - lat) < 0.00015 &&
    Math.abs(prevLng - lng) < 0.00015
  ) {
    const lastAt = existing.providerLocationUpdatedAt?.getTime?.() ?? 0;
    if (Date.now() - lastAt < 12_000) {
      return existing;
    }
  }

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("buyer_service_requests")
    .update({
      provider_lat: lat,
      provider_lng: lng,
      provider_location_updated_at: now,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) {
    throw new Error(`Supabase update provider location failed: ${error.message}`);
  }
  if (!data) return null;
  return rowToBuyerServiceRequest(data as BuyerServiceRequestRow);
}

export async function updateBuyerServiceRequestDestinationCoords(
  id: string,
  lat: number,
  lng: number,
): Promise<BuyerServiceRequest | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("buyer_service_requests")
    .update({
      destination_lat: lat,
      destination_lng: lng,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) {
    throw new Error(`Supabase update destination coords failed: ${error.message}`);
  }
  if (!data) return null;
  return rowToBuyerServiceRequest(data as BuyerServiceRequestRow);
}

export async function attachVehicleToServiceRequest(
  id: string,
  vehicleId: string,
): Promise<BuyerServiceRequest | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("buyer_service_requests")
    .update({ vehicle_id: vehicleId })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) {
    throw new Error(`Supabase attach vehicle to service request failed: ${error.message}`);
  }
  if (!data) return null;
  return rowToBuyerServiceRequest(data as BuyerServiceRequestRow);
}

export async function updateBuyerServiceRequestStatusById(
  id: string,
  status: BuyerServiceRequest["status"]
): Promise<BuyerServiceRequest | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("buyer_service_requests")
    .update({ status })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) {
    throw new Error(`Supabase update buyer service request status failed: ${error.message}`);
  }
  if (!data) return null;
  return rowToBuyerServiceRequest(data as BuyerServiceRequestRow);
}

/** Sets status to matched and assigns provider (or re-affirms same provider). Returns null if another provider already owns the job. */
export async function vendorAcceptServiceRequest(id: string, providerId: string): Promise<BuyerServiceRequest | null> {
  const existing = await getBuyerServiceRequestById(id);
  if (!existing) return null;

  if (
    existing.providerId === providerId &&
    (existing.status === "matched" || existing.status === "in_progress")
  ) {
    return existing;
  }

  if (existing.providerId && existing.providerId !== providerId) return null;
  if (existing.status !== "pending") return null;

  const busyElsewhere = await getActiveFulfillmentRequestForVendor(providerId);
  if (busyElsewhere != null && busyElsewhere.id !== id) return null;

  const supabase = createAdminClient();
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("buyer_service_requests")
    .update({
      status: "matched",
      provider_id: providerId,
      accepted_at: now,
    })
    .eq("id", id)
    .eq("status", "pending")
    .or(`provider_id.is.null,provider_id.eq.${providerId}`)
    .select("*")
    .maybeSingle();
  if (error) {
    throw new Error(`Supabase vendor accept service request failed: ${error.message}`);
  }
  if (!data) {
    const again = await getBuyerServiceRequestById(id);
    if (
      again?.providerId === providerId &&
      (again.status === "matched" || again.status === "in_progress")
    ) {
      return again;
    }
    return null;
  }

  const assignments = await listAssignmentsForRequest(id);
  await Promise.all(
    assignments
      .filter((assignment) => assignment.response === "pending")
      .map((assignment) =>
        updateAssignmentResponse(
          assignment.id,
          assignment.provider_id === providerId ? "accepted" : "declined",
        ),
      ),
  );

  return rowToBuyerServiceRequest(data as BuyerServiceRequestRow);
}

/**
 * When a job has no provider_id yet (legacy or partial updates), bind the acting vendor so
 * in_progress / completed PATCH and dispatch stages can authorize correctly.
 */
export async function assignProviderToUnassignedServiceRequest(
  id: string,
  providerId: string,
): Promise<BuyerServiceRequest | null> {
  const existing = await getBuyerServiceRequestById(id);
  if (!existing) return null;
  if (existing.providerId != null) {
    return existing.providerId === providerId ? existing : null;
  }

  const busyElsewhere = await getActiveFulfillmentRequestForVendor(providerId);
  if (busyElsewhere != null && busyElsewhere.id !== id) return null;

  const supabase = createAdminClient();
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("buyer_service_requests")
    .update({
      provider_id: providerId,
      accepted_at: now,
    })
    .eq("id", id)
    .is("provider_id", null)
    .select("*")
    .maybeSingle();
  if (error) {
    throw new Error(`Supabase assign provider to unassigned request failed: ${error.message}`);
  }
  if (!data) return null;
  return rowToBuyerServiceRequest(data as BuyerServiceRequestRow);
}

export async function countCompletedJobsForProvider(providerId: string): Promise<number> {
  const supabase = createAdminClient();
  const { count, error } = await supabase
    .from("buyer_service_requests")
    .select("id", { count: "exact", head: true })
    .eq("provider_id", providerId)
    .eq("status", "completed");
  if (error) {
    throw new Error(`Supabase count provider completed jobs failed: ${error.message}`);
  }
  return count ?? 0;
}

export async function listBuyerProviderRatings(customerId: string): Promise<BuyerProviderRating[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("buyer_provider_ratings")
    .select("*")
    .eq("customer_id", customerId)
    .order("updated_at", { ascending: false });
  if (error) {
    throw new Error(`Supabase list buyer provider ratings failed: ${error.message}`);
  }
  return (data as BuyerProviderRatingRow[] | null)?.map(rowToBuyerProviderRating) ?? [];
}

/** Admin analytics: aggregate provider ratings. */
export async function listAllBuyerProviderRatings(limit = 5000): Promise<BuyerProviderRating[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("buyer_provider_ratings")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    throw new Error(`Supabase list all buyer provider ratings failed: ${error.message}`);
  }
  return (data as BuyerProviderRatingRow[] | null)?.map(rowToBuyerProviderRating) ?? [];
}

export async function upsertBuyerProviderRating(rating: BuyerProviderRatingUpsert): Promise<BuyerProviderRating> {
  const supabase = createAdminClient();
  const id = rating.id ?? `${rating.customerId}-${rating.providerId}`;
  const row = {
    id,
    customer_id: rating.customerId,
    provider_id: rating.providerId,
    stars: rating.stars,
  };
  const { data, error } = await supabase
    .from("buyer_provider_ratings")
    .upsert(row, { onConflict: "customer_id,provider_id" })
    .select("*")
    .single();
  if (error) {
    throw new Error(`Supabase upsert buyer provider rating failed: ${error.message}`);
  }
  return rowToBuyerProviderRating(data as BuyerProviderRatingRow);
}
