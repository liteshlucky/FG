import { getToken, decode } from 'next-auth/jwt';

export async function getAuthenticatedUser(req) {
    try {
        const secret = process.env.NEXTAUTH_SECRET;

        // 1. First check if there is an active session via cookie (Web Client)
        // Try standard getToken
        let token = await getToken({ req, secret });

        // Fallback 1: Try secureCookie: true explicitly (for HTTPS/Vercel production deployments)
        if (!token) {
            token = await getToken({ req, secret, secureCookie: true });
        }

        // Fallback 2: Try secureCookie: false explicitly
        if (!token) {
            token = await getToken({ req, secret, secureCookie: false });
        }

        // Fallback 3: Extract token from request cookies object directly and decode
        if (!token) {
            const rawToken = 
                req.cookies?.get?.('__Secure-next-auth.session-token')?.value || 
                req.cookies?.get?.('next-auth.session-token')?.value;

            if (rawToken) {
                token = await decode({ token: rawToken, secret });
            }
        }

        // Fallback 4: Parse Cookie header directly and decode
        if (!token) {
            const cookieHeader = req.headers?.get?.('cookie') || req.headers?.get?.('Cookie') || '';
            const match = cookieHeader.match(/(?:__Secure-next-auth\.session-token|next-auth\.session-token)=([^;]+)/);
            if (match && match[1]) {
                token = await decode({ token: match[1], secret });
            }
        }

        if (token) {
            return {
                id: token.sub || token.id,
                name: token.name,
                email: token.email,
                role: token.role || 'admin',
                trainerId: token.trainerId || null,
            };
        }

        // 2. Check if there is an Authorization header (Mobile Client)
        const authHeader = req.headers?.get?.('authorization') || req.headers?.get?.('Authorization');
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const tokenString = authHeader.substring(7);
            const decoded = await decode({
                token: tokenString,
                secret,
            });
            if (decoded) {
                return {
                    id: decoded.sub || decoded.id,
                    name: decoded.name,
                    email: decoded.email,
                    role: decoded.role || 'admin',
                    trainerId: decoded.trainerId || null,
                };
            }
        }
    } catch (error) {
        console.error('Error authenticating user in getAuthenticatedUser:', error);
    }
    return null;
}

