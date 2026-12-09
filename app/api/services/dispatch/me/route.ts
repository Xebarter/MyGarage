import {
  getActiveFulfillmentRequestForVendor,
  getPendingAssignmentForVendor,
  touchVendorDispatchSeen,
} from '@/lib/supabase/service-dispatch-repo';
import {
  claimNextOfferForVendorThrottled,
  processStaleOffersThrottled,
} from '@/lib/service-dispatch';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    const vendorId = new URL(req.url).searchParams.get('vendorId');
    if (!vendorId) {
      return NextResponse.json({ error: 'vendorId is required' }, { status: 400 });
    }
    // Heartbeat + maintenance are throttled so duty polling does not burn Disk IO.
    await touchVendorDispatchSeen(vendorId);
    await processStaleOffersThrottled();
    try {
      await claimNextOfferForVendorThrottled(vendorId);
    } catch (error) {
      console.error('claimNextOfferForVendor failed:', error);
    }
    const [offer, activeJob] = await Promise.all([
      getPendingAssignmentForVendor(vendorId),
      getActiveFulfillmentRequestForVendor(vendorId),
    ]);
    return NextResponse.json({
      offer: offer
        ? {
            assignment: {
              id: offer.id,
              requestId: offer.request_id,
              providerId: offer.provider_id,
              assignedAt: offer.assigned_at,
              response: offer.response,
            },
            request: offer.request,
          }
        : null,
      activeJob,
    });
  } catch (error) {
    console.error('GET dispatch me:', error);
    return NextResponse.json({ error: 'Failed to load dispatch state' }, { status: 500 });
  }
}
