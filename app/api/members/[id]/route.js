import dbConnect from '@/lib/db';
import Member from '@/models/Member';
import Counter from '@/models/Counter';
import Plan from '@/models/Plan';
import PTplan from '@/models/PTplan';
import Discount from '@/models/Discount';
import Trainer from '@/models/Trainer';
import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/authHelper';


export const dynamic = 'force-dynamic';
export async function GET(request, { params }) {
    await dbConnect();
    const user = await getAuthenticatedUser(request);
    if (!user) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    try {
        const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
        const query = isObjectId ? { _id: id } : { memberId: id };
        
        const member = await Member.findOne(query).populate('planId').populate('discountId').populate('ptPlanId').populate('trainerId');
        if (!member) {
            return NextResponse.json({ success: false, error: 'Member not found' }, { status: 404 });
        }

        // Calculate membership dates if missing
        const memberObj = member.toObject();
        if (memberObj.planId) {
            if (!memberObj.membershipStartDate) {
                memberObj.membershipStartDate = memberObj.joinDate;
            }
            if (!memberObj.membershipEndDate && memberObj.planId.duration) {
                const startDate = new Date(memberObj.membershipStartDate);
                const endDate = new Date(startDate);
                endDate.setMonth(endDate.getMonth() + memberObj.planId.duration);
                memberObj.membershipEndDate = endDate;
            }
        }

        // Auto-update status to Expired if membershipEndDate has passed
        if (memberObj.membershipEndDate && new Date(memberObj.membershipEndDate).getTime() < new Date().getTime()) {
            memberObj.status = 'Expired';
            // Persist status change to database if currently active
            if (member.status !== 'Expired') {
                Member.updateOne({ _id: member._id }, { status: 'Expired' }).catch(err => console.error('Error updating expired status:', err));
            }
        }

        return NextResponse.json({ success: true, data: memberObj });
    } catch (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
}

export async function PUT(request, { params }) {
    await dbConnect();
    const user = await getAuthenticatedUser(request);
    if (!user) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    try {
        const body = await request.json();

        // Handle empty strings for ObjectId fields
        if (body.discountId === '') body.discountId = null;
        if (body.planId === '') body.planId = null;
        if (body.ptPlanId === '') body.ptPlanId = null;
        if (body.trainerId === '') body.trainerId = null;

        // Remove empty strings for optional enums
        if (body.gender === '') delete body.gender;
        if (body.status === '') delete body.status;
        if (body.paymentStatus === '') delete body.paymentStatus;
        
        const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
        const query = isObjectId ? { _id: id } : { memberId: id };
        
        // Auto-recalculate payment statuses if financials are manually overridden
        if (body.totalPlanPrice !== undefined || body.totalPaid !== undefined || body.admissionFeeAmount !== undefined) {
            const currentMember = await Member.findOne(query);
            if (currentMember) {
                const planTotal = (body.totalPlanPrice !== undefined ? Number(body.totalPlanPrice) : currentMember.totalPlanPrice || 0) + 
                                  (body.admissionFeeAmount !== undefined ? Number(body.admissionFeeAmount) : currentMember.admissionFeeAmount || 0);
                const paid = body.totalPaid !== undefined ? Number(body.totalPaid) : currentMember.totalPaid || 0;
                
                body.paymentStatus = paid >= planTotal && planTotal > 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid';
            }
        }

        if (body.ptTotalPlanPrice !== undefined || body.ptTotalPaid !== undefined) {
            const currentMember = await Member.findOne(query);
            if (currentMember) {
                const ptPlanTotal = body.ptTotalPlanPrice !== undefined ? Number(body.ptTotalPlanPrice) : currentMember.ptTotalPlanPrice || 0;
                const ptPaid = body.ptTotalPaid !== undefined ? Number(body.ptTotalPaid) : currentMember.ptTotalPaid || 0;
                
                body.ptPaymentStatus = ptPaid >= ptPlanTotal && ptPlanTotal > 0 ? 'paid' : ptPaid > 0 ? 'partial' : 'unpaid';
            }
        }

        const member = await Member.findOneAndUpdate(query, body, {
            new: true,
            runValidators: true,
        });
        if (!member) {
            return NextResponse.json({ success: false, error: 'Member not found' }, { status: 404 });
        }
        return NextResponse.json({ success: true, data: member });
    } catch (error) {
        // Format Mongoose Validation Errors nicely
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return NextResponse.json({ success: false, error: messages.join(', ') }, { status: 400 });
        }
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
}

export async function DELETE(request, { params }) {
    await dbConnect();
    const user = await getAuthenticatedUser(request);
    if (!user) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    try {
        const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
        const query = isObjectId ? { _id: id } : { memberId: id };
        
        const deletedMember = await Member.findOneAndDelete(query);
        if (!deletedMember) {
            return NextResponse.json({ success: false, error: 'Member not found' }, { status: 404 });
        }

        // Logic to recycle memberId if the *last* member was deleted
        if (deletedMember.memberId) {
            // Extract the numeric part of the deleted member's ID
            const numericPart = deletedMember.memberId.replace(/^\D+/g, '');
            const deletedIdVal = parseInt(numericPart);

            if (!isNaN(deletedIdVal)) {
                // Find the current counter
                const counter = await Counter.findById('memberId');
                if (counter && counter.seq === deletedIdVal) {
                    // This was the very last member added. We can safely decrement the counter.
                    await Counter.findByIdAndUpdate(
                        { _id: 'memberId' },
                        { $inc: { seq: -1 } }
                    );
                    console.log(`Recycled memberId: Decremented counter from ${counter.seq} to ${counter.seq - 1}`);
                }
            }
        }

        return NextResponse.json({ success: true, data: {} });
    } catch (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
}
