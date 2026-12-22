import dbConnect from '@/lib/db';
import Payment from '@/models/Payment';
import Member from '@/models/Member';
import { recalculatePaidTotals } from '@/lib/paymentCalculations';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * POST /api/members/[id]/recalculate
 * Recalculates totalPaid and paymentStatus for a member by summing the payments of the current plan cycle.
 * Call this to fix stale balance after manual payment deletions.
 */
export async function POST(request, { params }) {
    await dbConnect();
    const { id } = await params;

    try {
        const member = await Member.findById(id);
        if (!member) {
            return NextResponse.json({ success: false, error: 'Member not found' }, { status: 404 });
        }

        const payments = await Payment.find({ memberId: member._id });
        recalculatePaidTotals(member, payments);

        const { totalPaid, ptTotalPaid } = member;
        const planTotal = (member.totalPlanPrice || 0) + (member.admissionFeeAmount || 0);
        const ptPlanTotal = member.ptTotalPlanPrice || 0;

        await member.save();

        return NextResponse.json({
            success: true,
            data: {
                memberId:      member.memberId,
                name:          member.name,
                totalPaid,
                ptTotalPaid,
                totalPlanPrice: planTotal,
                ptTotalPlanPrice: ptPlanTotal,
                balance:       planTotal - totalPaid,
                ptBalance:     ptPlanTotal - ptTotalPaid,
                paymentStatus: member.paymentStatus,
                ptPaymentStatus: member.ptPaymentStatus,
            }

        });
    } catch (error) {
        console.error('Recalculate error:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
