import jwt from "jsonwebtoken"
import User, { emailCollation } from "../models/user.model.js";
import { verifiedFirebaseIdentity } from "../middlewares/user.middleware.js";

const verifyUser = async (token, authType) => {
    let email;

    if (authType == "firebase") {
        const decoded = await verifiedFirebaseIdentity(token);
        email = decoded.email;
    } else if (authType == "normal") {
        const decoded = jwt.verify(token, process.env.JWT_SERECT)
        email = decoded.email;
    } else{
        return false;
    }

    const user = await User.findOne({ email }).collation(emailCollation).select("-password").lean();
    if (!user) {
        return false;
    }
    return user;
}

export default verifyUser;
