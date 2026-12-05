import jwt from "jsonwebtoken";
import User, { emailCollation } from "../models/user.model.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getAuth } from "firebase-admin/auth";
import app from "../configs/firebaseAdmin.js";

export async function verifiedFirebaseIdentity(token) {
    try {
        const identity = await getAuth(app).verifyIdToken(token);
        if (identity.email_verified && identity.email) return identity;
    } catch {
        throw new ApiError(401, "Invalid or expired Firebase token");
    }
    throw new ApiError(401, "A verified email address is required.");
}

const verifyUser = asyncHandler(async (req, res, next) => {
    const authHeader = req.headers.authorization;

    const firebaseToken = authHeader?.startsWith("Bearer ")
        ? authHeader.substring(7)
        : null;

    const cookieToken = req.cookies?.authToken;
    let email;

    // Firebase authentication gets priority
    if (firebaseToken) {
        email = (await verifiedFirebaseIdentity(firebaseToken)).email;
    }

    // Fall back to JWT cookie
    else if (cookieToken) {
        try {
            const decoded = jwt.verify(
                cookieToken,
                process.env.JWT_SERECT
            );

            email = decoded.email;
        } catch (error) {
            throw new ApiError(
                401,
                "Invalid or expired authentication token"
            );
        }
    }

    // Neither authentication method available
    else {
        throw new ApiError(401, "Unauthorized");
    }

    const user = await User.findOne({ email })
        .collation(emailCollation)
        .select("-password")
        .lean();

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    req.user = user;

    next();
});

export { verifyUser };
