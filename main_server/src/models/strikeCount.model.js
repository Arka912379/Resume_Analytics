import mongoose from "mongoose";

const strikeCountSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true
    },

    strikeStartDate: {
        type: Date,
        default: Date.now,
        required: true
    },

    strikeCount: {
        type: Number,
        default: 1,
        required: true
    },
    lastActiveAt: Date
}, { timestamps: true });

const StrikeCount = mongoose.model("StrikeCount", strikeCountSchema);

const DAY_MS = 86_400_000;
const IST_OFFSET_MS = 330 * 60_000;

export async function recordStreakVisit(userId, now = new Date()) {
    const midnight = Math.floor((now.getTime() + IST_OFFSET_MS) / DAY_MS) * DAY_MS - IST_OFFSET_MS;
    // Older records have timestamps but no lastActiveAt.
    const previousVisit = { $ifNull: ["$lastActiveAt", "$updatedAt", "$strikeStartDate", null] };
    const countedSince = (ms) => ({
        $and: [{ $gt: ["$strikeCount", 0] }, { $gte: [previousVisit, new Date(ms)] }]
    });
    const alreadyCounted = countedSince(midnight);
    const consecutive = countedSince(midnight - DAY_MS);

    // MongoDB evaluates these expressions against the current record inside the write.
    const strike = await StrikeCount.findOneAndUpdate({ userId }, [{
        $set: {
            strikeCount: { $switch: {
                branches: [
                    { case: alreadyCounted, then: "$strikeCount" },
                    { case: consecutive, then: { $add: ["$strikeCount", 1] } }
                ],
                default: 1
            } },
            strikeStartDate: { $cond: [consecutive, { $ifNull: ["$strikeStartDate", previousVisit] }, now] },
            lastActiveAt: { $cond: [alreadyCounted, previousVisit, now] },
            createdAt: { $ifNull: ["$createdAt", now] },
            updatedAt: { $cond: [alreadyCounted, { $ifNull: ["$updatedAt", previousVisit] }, now] }
        }
    }], { upsert: true, returnDocument: "after", updatePipeline: true, timestamps: false })
        .select("strikeCount").lean();

    return { count: strike.strikeCount, validUntil: midnight + DAY_MS };
}

export default StrikeCount;
