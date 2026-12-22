import dbConnect from '@/lib/db';
import Payment from '@/models/Payment';
import Member from '@/models/Member';
import Plan from '@/models/Plan';
import PTplan from '@/models/PTplan';
import Settings from '@/models/Settings';
import Notification from '@/models/Notification';
import { DEFAULT_BILLED_BY } from '@/lib/billedBy';
import { sendEmailAlert } from '@/lib/email';
import { NextResponse } from 'next/server';


export const dynamic = 'force-dynamic';
export async function GET(request) {
    await dbConnect();
    try {
        const { searchParams } = new URL(request.url);
        const memberId = searchParams.get('memberId');
        const planType = searchParams.get('planType');
        const paymentStatus = searchParams.get('paymentStatus');

        let query = {};
        if (memberId) query.memberId = memberId;
        if (planType) query.planType = planType;
        if (paymentStatus) query.paymentStatus = paymentStatus;

        const payments = await Payment.find(query)
            .populate('memberId')
            .sort({ createdAt: -1 });

        // Manually populate planId based on planType
        for (let payment of payments) {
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
        }

        return NextResponse.json({ success: true, data: payments });
    } catch (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
}

export async function POST(request) {
    await dbConnect();
    try {
        const body = await request.json();

        // Import utilities dynamically if needed, or at top level (better at top, but sticking to file structure)
        const { calculatePaymentStatus, generateReceiptNumber } = await import('@/lib/paymentCalculations');
        const Plan = (await import('@/models/Plan')).default;

        // 1. Prepare Payment Data
        const paymentData = {
            ...body,
            paymentStatus: 'completed',
            receiptNumber: generateReceiptNumber(),
            billedBy: body.billedBy || DEFAULT_BILLED_BY,
            paymentDate: body.paymentDate || new Date(),
        };

        // Determine Membership Action
        if (body.isRenewal) {
            paymentData.membershipAction = 'renewal';
        } else if (body.activateMembership) {
            paymentData.membershipAction = 'new';
        } else if (body.membershipAction) {
            paymentData.membershipAction = body.membershipAction;
        }

        // 2. Handle Member Updates
        const member = await Member.findById(body.memberId);
        if (!member) throw new Error('Member not found');

        const isPT = body.planType === 'pt_plan' || body.planType === 'PTplan';

        // Logic for Membership Changes (New/Renewal/Upgrade)
        if ((body.isRenewal && !isPT) || (body.activateMembership && body.planType === 'membership')) {
            const planIdToUse = body.renewalPlanId || body.planId || member.planId;

            if (planIdToUse) {
                const plan = await Plan.findById(planIdToUse);
                if (plan) {
                    // Update Member Plan Details
                    member.planId = plan._id;
                    member.totalPlanPrice = plan.price; // Update snapshot of price

                    // Set Dates
                    const startDate = body.renewalStartDate ? new Date(body.renewalStartDate) : new Date();
                    member.membershipStartDate = startDate;

                    const endDate = new Date(startDate);
                    endDate.setMonth(endDate.getMonth() + plan.duration);
                    member.membershipEndDate = endDate;

                    // Reset Payment Tracking for new cycle
                    member.totalPaid = 0; // Will be added to below
                    if (body.isRenewal) {
                        // Admission fee is one-time; don't bill it again on renewal
                        member.admissionFeeAmount = 0;
                    }

                    // Allow overriding plan price if provided (custom discount/deal)
                    if (body.customPlanPrice) {
                        member.totalPlanPrice = parseFloat(body.customPlanPrice);
                    }

                    // Snapshot plan price in payment too
                    paymentData.planPrice = member.totalPlanPrice;
                }
            }

            member.status = 'Active';
        }

        // Logic for PT Plan
        if (isPT) {
            if (body.planId) {
                const PTplan = (await import('@/models/PTplan')).default;
                const ptPlan = await PTplan.findById(body.planId);
                if (ptPlan) {
                    member.ptTotalPlanPrice = ptPlan.price;
                    if (body.isRenewal) {
                        // Start a fresh balance for the new PT cycle
                        member.ptTotalPaid = 0; // Will be added to below
                        if (body.customPlanPrice) {
                            member.ptTotalPlanPrice = parseFloat(body.customPlanPrice);
                        }
                        paymentData.planPrice = member.ptTotalPlanPrice;
                    }
                }
                member.ptPlanId = body.planId;
            }
            if (body.trainerId) {
                member.trainerId = body.trainerId;
            }
            if (body.ptStartDate) {
                member.ptStartDate = new Date(body.ptStartDate);
            }
            if (body.ptEndDate) {
                member.ptEndDate = new Date(body.ptEndDate);
            }
        }

        // Update Discount globally
        if (body.discountId !== undefined) {
            member.discountId = body.discountId || null;
        }

        // 3. Create Payment Record
        const payment = await Payment.create(paymentData);

        // 4. Update Member Totals
        // 4. Update Member Totals
        if (isPT) {
            member.ptTotalPaid = (member.ptTotalPaid || 0) + payment.amount;
            member.ptPaymentStatus = calculatePaymentStatus(
                member.ptTotalPlanPrice || 0,
                member.ptTotalPaid,
                0
            );
        } else {
            member.totalPaid = (member.totalPaid || 0) + payment.amount;
            
            if (body.admissionFee && body.admissionFee > 0) {
                member.admissionFeeAmount = body.admissionFee;
            }

            member.paymentStatus = calculatePaymentStatus(
                member.totalPlanPrice || 0,
                member.totalPaid,
                member.admissionFeeAmount || 0
            );
        }

        // Update last payment info globally
        member.lastPaymentDate = payment.paymentDate;
        member.lastPaymentAmount = payment.amount;

        await member.save({ validateModifiedOnly: true });

        // 6. Trigger Notification if enabled
        try {
            const settings = await Settings.findOne({ singletonKey: 'GLOBAL_SETTINGS' });
            if (settings?.preferences?.paymentReceived) {
                await Notification.create({
                    title: 'Payment Received',
                    message: `₹${payment.amount} received from ${member.name} (${member.memberId}).`,
                    type: 'success',
                    link: `/dashboard/members/${member.memberId || member._id}`
                });

                // 2. Send Email Alert in real-time if recipients are configured
                if (settings.notificationEmails && settings.notificationEmails.length > 0) {
                    const planName = (payment.planType === 'pt_plan' || payment.planType === 'PTplan') ? 'Personal Training' : 'Membership';
                    const categoryText = payment.paymentCategory ? `${payment.paymentCategory} — ${planName}` : planName;
                    const formattedDate = new Date(payment.paymentDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                    
                    const htmlContent = `
                        <h2>Payment Received</h2>
                        <p><strong>Amount:</strong> ₹${payment.amount}</p>
                        <p><strong>Category:</strong> ${categoryText}</p>
                        <p><strong>Date:</strong> ${formattedDate}</p>
                        <p><strong>Method:</strong> <span style="text-transform: capitalize;">${payment.paymentMode?.replace('_', ' ') || 'Cash'}</span></p>
                        <p><strong>Member:</strong> ${member.name} (${member.memberId || 'N/A'})</p>
                        <p><strong>Billed By:</strong> ${payment.billedBy}</p>
                        <p><strong>Receipt:</strong> ${payment.receiptNumber || 'N/A'}</p>
                        <br/>
                        <p><a href="${process.env.NEXTAUTH_URL}/dashboard/members/${member.memberId || member._id}">View Member Profile</a></p>
                    `;
                    await sendEmailAlert(settings.notificationEmails, `💰 Payment of ₹${payment.amount} from ${member.name}`, htmlContent);
                }
            }
        } catch (notifErr) {
            console.error('Failed to create payment notification:', notifErr);
            // Don't fail the payment process if notification fails
        }

        return NextResponse.json({ success: true, data: payment }, { status: 201 });
    } catch (error) {
        console.error('Payment creation error:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
}
