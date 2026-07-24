import { getToken, decode } from 'next-auth/jwt';

export async function getAuthenticatedUser(req) {
    try {
        // 1. First check if there is an active session via cookie (Web Client)
        // getToken handles extracting cookie and decoding
        const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
        if (token) {
            return {
                id: token.sub || token.id,
                name: token.name,
                email: token.email,
            };
        }

        // 2. Check if there is an Authorization header (Mobile Client)
        const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const tokenString = authHeader.substring(7);
            const decoded = await decode({
                token: tokenString,
                secret: process.env.NEXTAUTH_SECRET,
            });
            if (decoded) {
                return {
                    id: decoded.sub || decoded.id,
                    name: decoded.name,
                    email: decoded.email,
                };
            }
        }
    } catch (error) {
        console.error('Error authenticating user in getAuthenticatedUser:', error);
    }
    return null;
}
