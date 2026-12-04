import mongoose from "mongoose";

const otpSchema = new mongoose.Schema({
    email: { type: String, required: true },
    registrationToken: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    OTPNO: {
        type: Number,
        required: true,
        trim: true
    },
    referenceCode: {
        type: String,
        required: true,
        trim: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: 600 // 600 seconds = 10 minutes
    }
},{timestamps:true});

const OTP = mongoose.model("OTP", otpSchema);

export default OTP;
