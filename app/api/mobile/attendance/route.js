import dbConnect from '@/lib/db';
import TrainerAttendance from '@/models/TrainerAttendance';
import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/authHelper';

export const dynamic = 'force-dynamic';

export async function GET(request) {
    await dbConnect();
    const user = await getAuthenticatedUser(request);
    
    if (!user || !user.trainerId) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);

        const attendance = await TrainerAttendance.findOne({
            trainerId: user.trainerId,
            date: today,
        });

        return NextResponse.json({ success: true, data: attendance });
    } catch (error) {
        console.error('Attendance API Error:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

export async function POST(request) {
    await dbConnect();
    const user = await getAuthenticatedUser(request);
    
    if (!user) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    if (user.role !== 'trainer' && user.role !== 'sales' && user.role !== 'admin') {
         return NextResponse.json({ success: false, error: 'Unauthorized role for attendance' }, { status: 403 });
    }
    
    if (!user.trainerId) {
         return NextResponse.json({ success: false, error: 'No trainer profile linked to this user' }, { status: 400 });
    }

    try {
        const body = await request.json();
        const { action, location } = body; 

        const today = new Date();
        today.setUTCHours(0, 0, 0, 0); 

        let attendance = await TrainerAttendance.findOne({
            trainerId: user.trainerId,
            date: today,
        });

        if (action === 'check-in') {
            if (attendance && attendance.checkIn) {
                return NextResponse.json({ success: false, error: 'Already checked in today' }, { status: 400 });
            }

            if (!attendance) {
                attendance = new TrainerAttendance({
                    trainerId: user.trainerId,
                    date: today,
                    status: 'present'
                });
            }
            
            attendance.checkIn = new Date();
            if (location && location.coords) {
                attendance.checkInLocation = {
                    lat: location.coords.latitude,
                    lng: location.coords.longitude
                };
            }
            await attendance.save();

            return NextResponse.json({ success: true, message: 'Checked in successfully', data: attendance });
        } 
        else if (action === 'check-out') {
            if (!attendance || !attendance.checkIn) {
                return NextResponse.json({ success: false, error: 'Must check in first' }, { status: 400 });
            }
            if (attendance.checkOut) {
                return NextResponse.json({ success: false, error: 'Already checked out today' }, { status: 400 });
            }

            attendance.checkOut = new Date();
            if (location && location.coords) {
                attendance.checkOutLocation = {
                    lat: location.coords.latitude,
                    lng: location.coords.longitude
                };
            }
            await attendance.save();

            return NextResponse.json({ success: true, message: 'Checked out successfully', data: attendance });
        }

        return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });

    } catch (error) {
        console.error('Attendance API Error:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
