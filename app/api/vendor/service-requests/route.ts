import {
  assignProviderToUnassignedServiceRequest,
  getBuyerServiceRequestById,
  getVendorScopedBuyerServiceRequests,
  updateBuyerServiceRequestDestinationCoords,
  updateBuyerServiceRequestProviderLocation,
  updateBuyerServiceRequestStatus,
  vendorAcceptServiceRequest,
} from '@/lib/db';
import { recordGarageServiceCompletion, parseGarageCompletionBody } from '@/lib/garage-service';
import { getActiveFulfillmentRequestForVendor } from '@/lib/supabase/service-dispatch-repo';
import { listVehicleServiceHistoryByRequestIds } from '@/lib/supabase/vehicle-service-history-repo';
import { parseMapPoint } from '@/lib/maps/coords';
import { NextRequest, NextResponse } from 'next/server';

function sameVendor(providerId: unknown, vendorId: string) {
  if (!vendorId) return false;
  const a = typeof providerId === 'string' ? providerId.trim() : String(providerId ?? '').trim();
  const b = vendorId.trim();
  return a !== '' && a === b;
}

export async function GET(req: NextRequest) {
  try {
    const vendorId = new URL(req.url).searchParams.get('vendorId')?.trim() ?? '';
    if (!vendorId) {
      return NextResponse.json({ error: 'vendorId is required' }, { status: 400 });
    }
    const requests = await getVendorScopedBuyerServiceRequests(vendorId, 80);
    const historyByRequest = await listVehicleServiceHistoryByRequestIds(
      requests.filter((r) => r.status === 'completed').map((r) => r.id),
    );
    return NextResponse.json(
      requests.map((request) => {
        const report = request.id ? historyByRequest[request.id] : undefined;
        return {
          ...request,
          garageReport: report
            ? {
                notes: report.notes,
                findings: report.findings,
                recommendations: report.recommendations,
                partsUsed: report.partsUsed,
                odometerKm: report.odometerKm,
                photoUrls: report.photoUrls,
                nextServiceHint: null,
              }
            : null,
        };
      }),
    );
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch service requests' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const id = typeof body.id === 'string' ? body.id.trim() : '';
    const vendorId = typeof body.vendorId === 'string' ? body.vendorId.trim() : '';
    const status = typeof body.status === 'string' ? body.status : undefined;

    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const existing = await getBuyerServiceRequestById(id);
    if (!existing) {
      return NextResponse.json({ error: 'Service request not found' }, { status: 404 });
    }

    const livePoint = parseMapPoint(body.providerLat, body.providerLng);
    if (livePoint) {
      if (!vendorId) {
        return NextResponse.json({ error: 'vendorId is required to update live location' }, { status: 400 });
      }
      if (!sameVendor(existing.providerId, vendorId)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      const updated = await updateBuyerServiceRequestProviderLocation(id, livePoint.lat, livePoint.lng);
      return NextResponse.json(updated);
    }

    const destPoint = parseMapPoint(body.destinationLat, body.destinationLng);
    if (destPoint && existing.destinationLat == null) {
      if (!vendorId) {
        return NextResponse.json({ error: 'vendorId is required' }, { status: 400 });
      }
      if (!sameVendor(existing.providerId, vendorId)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      const updated = await updateBuyerServiceRequestDestinationCoords(id, destPoint.lat, destPoint.lng);
      return NextResponse.json(updated);
    }

    if (!status) {
      return NextResponse.json({ error: 'status or coordinates payload is required' }, { status: 400 });
    }
    if (!['pending', 'matched', 'in_progress', 'completed', 'cancelled'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }
    if (!vendorId) {
      return NextResponse.json({ error: 'vendorId is required' }, { status: 400 });
    }

    if (status === 'matched') {
      const busy = await getActiveFulfillmentRequestForVendor(vendorId);
      if (busy != null && busy.id !== id) {
        return NextResponse.json(
          {
            error:
              'You already have an active job. Complete it or wait for the buyer to cancel before accepting another.',
            code: 'ACTIVE_JOB',
            activeJobId: busy.id,
          },
          { status: 409 },
        );
      }
      const updated = await vendorAcceptServiceRequest(id, vendorId);
      if (!updated) {
        const latest = await getBuyerServiceRequestById(id);
        if (
          latest?.providerId === vendorId &&
          (latest.status === 'matched' || latest.status === 'in_progress')
        ) {
          return NextResponse.json(latest);
        }
        return NextResponse.json(
          {
            error: 'Cannot accept this job (it may already be assigned to another provider).',
            code: 'ALREADY_TAKEN',
          },
          { status: 409 },
        );
      }
      return NextResponse.json(updated);
    }

    let authorizedRow = existing;
    if (!sameVendor(authorizedRow.providerId, vendorId)) {
      const canSelfAssign =
        (authorizedRow.providerId == null || String(authorizedRow.providerId).trim() === '') &&
        (status === 'in_progress' || status === 'completed');
      if (canSelfAssign) {
        const assigned = await assignProviderToUnassignedServiceRequest(id, vendorId);
        if (!assigned) {
          return NextResponse.json(
            { error: 'Cannot update this job (not assigned to you or you already have another active job).' },
            { status: 403 },
          );
        }
        authorizedRow = assigned;
      } else {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    const updated = await updateBuyerServiceRequestStatus(id, status as 'pending' | 'matched' | 'in_progress' | 'completed' | 'cancelled');
    if (!updated) {
      return NextResponse.json({ error: 'Service request not found' }, { status: 404 });
    }

    if (status === 'completed') {
      const report = parseGarageCompletionBody(body);
      await recordGarageServiceCompletion({
        serviceRequestId: id,
        providerId: vendorId,
        ...report,
        vehicleStatus: report.vehicleStatus ?? 'no_active_issues',
      });
    }

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: 'Failed to update service request' }, { status: 500 });
  }
}
