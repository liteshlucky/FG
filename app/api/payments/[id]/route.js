
import dbConnect from '@/lib/db';
import Payment from '@/models/Payment';
import Member from '@/models/Member';
import Plan from '@/models/Plan';
import PTplan from '@/models/PTplan';
import { BILLED_BY_OPTIONS } from '@/lib/billedBy';
import { getCurrentCyclePayments, isPTPayment, paidAmount, setPaidTotal } from '@/lib/paymentCalculations';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Does this payment count towards the member's current membership/PT balance?
async function isInCurrentCycle(payment) {
    const payments = await Payment.find({ memberId: payment.memberId });
    return getCurrentCyclePayments(payments, isPTPayment(payment)).some(p => p._id.equals(payment._id));
}

// Shift the member's membership or PT paid total by the change in one payment.
// Payments from before the last renewal are history and don't affect the balance.
async function adjustMemberBalance(payment, change, inCurrentCycle) {
    const member = await Member.findById(payment.memberId);
    if (!member) return;

    const isPT = isPTPayment(payment);
    const currentTotal = (isPT ? member.ptTotalPaid : member.totalPaid) || 0;
    // Always run this so the status stays right if the plan price changed too
    setPaidTotal(member, isPT, currentTotal + (inCurrentCycle ? change : 0));

    await member.save({ validateModifiedOnly: true });
}

export async function GET(request, { params }) {
    await dbConnect();
    const { id } = await params;
    try {
        const payment = await Payment.findById(id).populate('memberId');

        if (!payment) {
            return NextResponse.json({ success: false, error: 'Payment not found' }, { status: 404 });
        }

        if (payment.planId) {
            let modelName;
            if (payment.planType === 'membership' || payment.planType === 'Plan') {
                modelName = 'Plan';
            } else if (payment.planType === 'pt_plan' || payment.planType === 'PTplan') {
                modelName = 'PTplan';
            }

            if (modelName) {
                await payment.populate({ path: 'planId', model: modelName });
            }
        }

        return NextResponse.json({ success: true, data: payment });
    } catch (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
}

export async function PUT(request, { params }) {
    await dbConnect();
    const { id } = await params;
    try {
        const body = await request.json();

        const payment = await Payment.findById(id);
        if (!payment) {
            return NextResponse.json({ success: false, error: 'Payment not found' }, { status: 404 });
        }

        if (body.billedBy && !BILLED_BY_OPTIONS.includes(body.billedBy)) {
            return NextResponse.json({ success: false, error: 'Please select a valid Billed By name' }, { status: 400 });
        }

        const inCurrentCycle = await isInCurrentCycle(payment);

        // Update the payment record
        const updatedPayment = await Payment.findByIdAndUpdate(
            id,
            {
                $set: {
                    amount:          parseFloat(body.amount),
                    paymentDate:     body.paymentDate,
                    paymentMode:     body.paymentMode,
                    paymentCategory: body.paymentCategory,
                    notes:           body.notes,
                    transactionId:   body.transactionId,
                    planId:          body.planId || payment.planId,
                    billedBy:        body.billedBy || payment.billedBy
                }
            },
            { new: true }
        );

        // Update member active plan if requested
        if (body.updateMemberPlan) {
            const member = await Member.findById(payment.memberId);
            if (member) {
                if (body.planType === 'membership' && body.planId) {
                    const plan = await Plan.findById(body.planId);
                    if (plan) {
                        member.planId = plan._id;
                        member.totalPlanPrice = plan.price;
                        if (body.membershipStartDate) {
                            member.membershipStartDate = new Date(body.membershipStartDate);
                            const endDate = new Date(member.membershipStartDate);
                            endDate.setMonth(endDate.getMonth() + plan.duration);
                            member.membershipEndDate = endDate;
                        }
                    }
                } else if ((body.planType === 'pt_plan' || body.planType === 'PTplan') && body.planId) {
                    const ptPlan = await PTplan.findById(body.planId);
                    if (ptPlan) {
                        member.ptPlanId = ptPlan._id;
                        member.ptTotalPlanPrice = ptPlan.price;
                        if (body.ptStartDate) member.ptStartDate = new Date(body.ptStartDate);
                        if (body.ptEndDate) member.ptEndDate = new Date(body.ptEndDate);
                    }
                }
                // Only validate fields we modified
                await member.save({ validateModifiedOnly: true });
            }
        }

        await adjustMemberBalance(payment, paidAmount(updatedPayment) - paidAmount(payment), inCurrentCycle);

        return NextResponse.json({ success: true, data: updatedPayment });
    } catch (error) {
        console.error('Payment update error:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
}

export async function DELETE(request, { params }) {
    await dbConnect();
    const { id } = await params;
    try {
        const payment = await Payment.findById(id);
        if (!payment) {
            return NextResponse.json({ success: false, error: 'Payment not found' }, { status: 404 });
        }

        const inCurrentCycle = await isInCurrentCycle(payment);

        await Payment.findByIdAndDelete(id);
        await adjustMemberBalance(payment, -paidAmount(payment), inCurrentCycle);

        return NextResponse.json({ success: true, data: {} });
    } catch (error) {
        console.error('Payment delete error:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
}
