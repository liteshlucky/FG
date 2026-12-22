import dbConnect from '@/lib/db';
import Payment from '@/models/Payment';
import Member from '@/models/Member';
import { recalculatePaidTotals } from '@/lib/paymentCalculations';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * POST /api/members/recalculate-all
 * Fix all member balances by re-summing the payments of the current plan cycle.
 * Safe to run multiple times (idempotent).
 */
export async function POST() {
    await dbConnect();

    try {
        const members = await Member.find({});
        const results = [];

        for (const member of members) {
            const oldPaid = member.totalPaid;
            const oldPtPaid = member.ptTotalPaid || 0;

            const payments = await Payment.find({ memberId: member._id });
            recalculatePaidTotals(member, payments);

            const { totalPaid, ptTotalPaid, paymentStatus: newStatus, ptPaymentStatus: newPtStatus } = member;

            // Use updateOne to bypass Mongoose validation (e.g. required gender)
            await Member.updateOne(
                { _id: member._id },
                { $set: { 
                    totalPaid, 
                    paymentStatus: newStatus,
                    ptTotalPaid,
                    ptPaymentStatus: newPtStatus
                } }
            );

            // Only report members that changed
            if (oldPaid !== totalPaid || oldPtPaid !== ptTotalPaid) {
                results.push({
                    memberId: member.memberId,
                    name: member.name,
                    before: oldPaid,
                    after: totalPaid,
                    ptBefore: oldPtPaid,
                    ptAfter: ptTotalPaid,
                    paymentStatus: newStatus,
                    ptPaymentStatus: newPtStatus,
                });
            }
        }

        return NextResponse.json({
            success: true,
            fixed: results.length,
            details: results,
        });
    } catch (error) {
        console.error('Bulk recalculate error:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
