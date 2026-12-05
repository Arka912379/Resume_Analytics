import expres from "express"
import { checkEmailAvailability, findUserDataForForgetPassword, forgetPassword, getUserData, login, register, sendOtp, verifyOtp, updateProfile } from "../controllers/user.controller.js";
import { verifyUser } from "../middlewares/user.middleware.js";
import { options } from "../constants.js";
import { uploadProfilePhoto } from "../middlewares/multer.middleware.js";

const AuthRouter = expres.Router();


AuthRouter.post("/send-email",sendOtp);
AuthRouter.post("/check-email", checkEmailAvailability);
AuthRouter.post("/check-otp",verifyOtp);
AuthRouter.post("/login",login);
AuthRouter.post("/logout", (_req, res) => {
    res.clearCookie("authToken", options);
    return res.sendStatus(204);
});
AuthRouter.post("/register", uploadProfilePhoto, register);
AuthRouter.post("/find-data-forget",findUserDataForForgetPassword);
AuthRouter.post("/forget-passowrd",forgetPassword);
AuthRouter.patch("/profile", verifyUser, uploadProfilePhoto, updateProfile);
AuthRouter.get("/getuser",verifyUser,getUserData);



export default AuthRouter;
