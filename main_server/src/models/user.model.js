import mongoose from "mongoose"
const userSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        trim: true

    },
    userBio: String,
    needsResumeUpload: Boolean,
    mobile: String,
    gender: { type: String, enum: ['Male', 'Female', 'Other', 'Prefer not to say'] },
    dob: Date,
    imageUrl: {
        type: String,
        required: true,

    },
    password: {
        type: String,
        required: true,

    },
    apiCallDate:{
        type:Date,
    }

}, { timestamps: true })

// Apply the same email comparison to existing mixed-case addresses and new accounts.
export const emailCollation = { locale: "en", strength: 2 };
userSchema.index({ email: 1 }, { unique: true, collation: emailCollation });

const User = mongoose.model("User", userSchema);
export default User;
