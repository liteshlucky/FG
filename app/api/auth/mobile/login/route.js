import dbConnect from '@/lib/db';
import User from '@/models/User';
import bcrypt from 'bcryptjs';
import { encode } from 'next-auth/jwt';
import { NextResponse } from 'next/server';

export async function POST(req) {
    try {
        await dbConnect();
        
        const { email, password } = await req.json();
        
        if (!email || !password) {
            return NextResponse.json(
                { success: false, error: 'Email and password are required' },
                { status: 400 }
            );
        }

        // Find user in the database
        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user) {
            return NextResponse.json(
                { success: false, error: 'Invalid email or password' },
                { status: 401 }
            );
        }

        // Check password validity
        const isPasswordValid = bcrypt.compareSync(password, user.password);
        if (!isPasswordValid) {
            return NextResponse.json(
                { success: false, error: 'Invalid email or password' },
                { status: 401 }
            );
        }

        // Generate token using NextAuth JWT helper
        const token = await encode({
            token: {
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                role: user.role || 'admin',
                trainerId: user.trainerId ? user.trainerId.toString() : null,
                sub: user._id.toString(),
            },
            secret: process.env.NEXTAUTH_SECRET,
            maxAge: 30 * 24 * 60 * 60, // 30 days session
        });

        return NextResponse.json({
            success: true,
            user: {
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                role: user.role || 'admin',
                trainerId: user.trainerId ? user.trainerId.toString() : null,
            },
            token,
        });

    } catch (error) {
        console.error('Mobile login API error:', error);
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        );
    }
}
