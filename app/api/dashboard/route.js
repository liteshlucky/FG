import dbConnect from '@/lib/db';
import MemberListView from '@/models/MemberListView';
import Trainer from '@/models/Trainer';
import Attendance from '@/models/Attendance';
import '@/models/Plan';
import { getAuthenticatedUser } from '@/lib/authHelper';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request) {
    await dbConnect();
    
    // 1. Enforce authorization
    const user = await getAuthenticatedUser(request);
    if (!user) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const endOfToday = new Date(startOfToday);
        endOfToday.setDate(endOfToday.getDate() + 1);

        // Calculate future dates for expiry checks
        const in1Day = new Date(startOfToday);
        in1Day.setDate(in1Day.getDate() + 1);

        const in3Days = new Date(startOfToday);
        in3Days.setDate(in3Days.getDate() + 3);

        const in4Days = new Date(startOfToday);
        in4Days.setDate(in4Days.getDate() + 4);

        const in8Days = new Date(startOfToday);
        in8Days.setDate(in8Days.getDate() + 8);

        const in9Days = new Date(startOfToday);
        in9Days.setDate(in9Days.getDate() + 9);

        const in15Days = new Date(startOfToday);
        in15Days.setDate(in15Days.getDate() + 15);

        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        const thirtyDaysAgo = new Date(now);
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        // Run MongoDB aggregation queries in parallel
        const [
            totalClients,
            activeClients,
            inactiveClients,
            newClientsThisMonth,
            renewedThisMonth,
            totalDues,
            totalOverdue,
            activePT,
            inactivePT,
            noMembership,
            pendingClients,
            todaysDues,
            expiringToday,
            expiring1to3,
            expiring4to8,
            expiring9to15,
            expiringThisMonth,
            expiredUnder30,
            totalTrainers,
            todaysPresentIds
        ] = await Promise.all([
            // Basic counts
            MemberListView.countDocuments({}),
            MemberListView.countDocuments({ status: 'Active' }),
            MemberListView.countDocuments({ status: { $in: ['Expired', 'Inactive'] } }),
            MemberListView.countDocuments({ joinDate: { $gte: startOfMonth } }),
            MemberListView.countDocuments({ membershipStartDate: { $gte: startOfMonth } }),

            // Dues
            MemberListView.countDocuments({ paymentStatus: { $in: ['partial', 'unpaid'] } }),
            MemberListView.countDocuments({
                membershipEndDate: { $lt: now },
                paymentStatus: { $in: ['partial', 'unpaid'] }
            }),

            // PT stats
            MemberListView.countDocuments({ ptPlanId: { $exists: true, $ne: null } }),
            MemberListView.countDocuments({
                ptPlanId: { $exists: false },
                status: 'Active'
            }),

            // Other statuses
            MemberListView.countDocuments({ $or: [{ planId: { $exists: false } }, { planId: null }] }),
            MemberListView.countDocuments({ status: 'Pending' }),
            
            // Today's Dues
            MemberListView.countDocuments({
                membershipEndDate: { $gte: startOfToday, $lt: endOfToday },
                paymentStatus: { $in: ['partial', 'unpaid'] }
            }),

            // Expiry checks
            MemberListView.countDocuments({
                membershipEndDate: { $gte: startOfToday, $lt: endOfToday }
            }),
            MemberListView.countDocuments({
                membershipEndDate: { $gte: in1Day, $lte: in3Days }
            }),
            MemberListView.countDocuments({
                membershipEndDate: { $gte: in4Days, $lte: in8Days }
            }),
            MemberListView.countDocuments({
                membershipEndDate: { $gte: in9Days, $lte: in15Days }
            }),
            MemberListView.countDocuments({
                membershipEndDate: { $gte: startOfMonth, $lte: endOfMonth }
            }),
            MemberListView.countDocuments({
                membershipEndDate: { $gte: thirtyDaysAgo, $lt: now }
            }),

            // Trainer count
            Trainer.countDocuments({}),

            // Today's attendance
            Attendance.distinct('userId', {
                date: { $gte: startOfToday, $lt: endOfToday },
                userType: 'Member'
            })
        ]);

        const todaysPresent = Array.isArray(todaysPresentIds) ? todaysPresentIds.length : 0;
        const todaysAbsent = Math.max(0, activeClients - todaysPresent);

        return NextResponse.json({
            success: true,
            data: {
                totalClients,
                activeClients,
                inactiveClients,
                newClientsThisMonth,
                renewedThisMonth,
                totalDues,
                todaysDues,
                totalOverdue,
                activePT,
                inactivePT,
                todaysPresent,
                todaysAbsent,
                noMembership,
                pendingClients,
                totalTrainers,
                membershipExpiring: {
                    today: expiringToday,
                    days1to3: expiring1to3,
                    days4to8: expiring4to8,
                    days9to15: expiring9to15,
                    expiringThisMonth,
                    expiredUnder30Days: expiredUnder30,
                }
            }
        });

    } catch (error) {
        console.error('Error in GET /api/dashboard:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
