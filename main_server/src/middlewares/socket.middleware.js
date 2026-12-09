import verifyUser from '../utils/userVerifyForSocket.js';
const socketAuthMiddleware = async (socket, next) => {
    const { authType, token } = socket.handshake.auth || {};
    let credential = token;
    if (authType === 'normal' && !credential) {
        const origins = (process.env.CORS_ORIGIN || '').split(',').map(origin => origin.trim());
        const headers = socket.handshake.headers;
        if (headers['sec-fetch-site'] !== 'same-origin' && !origins.includes(headers.origin)) {
            return next(new Error('Interview connection origin is not allowed.'));
        }
        credential = socket.request.cookies?.authToken;
    }
    if (!credential || !['normal', 'firebase'].includes(authType)) {
        return next(new Error('Sign in to connect to the interview.'));
    }
    try {
        socket.user = await verifyUser(credential, authType);
        if (!socket.user) return next(new Error('Interview account not found.'));
    } catch {
        return next(new Error('Your interview session could not be verified. Sign in again.'));
    }
    next();
};

export { socketAuthMiddleware };
