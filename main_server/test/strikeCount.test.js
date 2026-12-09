import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import mongoose from "mongoose";
import StrikeCount, { recordStreakVisit } from "../src/models/strikeCount.model.js";

// Run against local MongoDB in a dedicated database for this test run.
const dbName = "streak_test_" + randomUUID().replaceAll("-", "");
before(async () => {
    await mongoose.connect(process.env.MONGODB_TEST_URI || "mongodb://127.0.0.1:27017", {
        dbName, serverSelectionTimeoutMS: 5000
    });
    await StrikeCount.init();
});
after(async () => {
    if (mongoose.connection.name === dbName && mongoose.connection.readyState === 1) {
        await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
});

test("counts calendar days at midnight IST and restarts after a missed day", async () => {
    const user = new mongoose.Types.ObjectId();
    const visit = date => recordStreakVisit(user, new Date(date));
    const first = await visit("2026-12-31T18:29:59.999Z");
    assert.equal(first.count, 1);
    assert.equal(first.validUntil, Date.parse("2026-12-31T18:30:00Z"));
    assert.equal((await visit("2026-12-31T18:30:00Z")).count, 2);
    assert.equal((await visit("2027-01-01T18:29:59Z")).count, 2);
    assert.equal((await visit("2027-01-03T10:00:00Z")).count, 1);
    const row = await StrikeCount.findOne({ userId: user }).lean();
    assert.equal(row.strikeStartDate.toISOString(), "2027-01-03T10:00:00.000Z");
});

test("parallel visits create one row and advance a continuing streak only once", async () => {
    const user = new mongoose.Types.ObjectId();
    const visitTogether = day => Promise.all(Array.from({ length: 20 }, () =>
        recordStreakVisit(user, new Date(day))));
    for (const result of await visitTogether("2028-02-28T00:00:00Z")) assert.equal(result.count, 1);
    for (const result of await visitTogether("2028-02-29T00:00:00Z")) assert.equal(result.count, 2);
    assert.equal(await StrikeCount.countDocuments({ userId: user }), 1);
    assert.equal((await recordStreakVisit(user, new Date("2028-02-28T23:59:00+05:30"))).count, 2);
    assert.equal((await recordStreakVisit(user, new Date("2028-03-01T00:00:00Z"))).count, 3);
});

test("uses the last recorded update for legacy streaks and initializes old zero counts", async () => {
    const start = new Date("2026-12-01T12:00:00Z");
    const last = new Date("2026-12-04T12:00:00Z");
    for (const [count, expected] of [[4, 5], [0, 1]]) {
        const userId = new mongoose.Types.ObjectId();
        await StrikeCount.collection.insertOne({ userId, strikeStartDate: start, strikeCount: count, updatedAt: last });
        assert.equal((await recordStreakVisit(userId, new Date("2026-12-05T12:00:00Z"))).count, expected);
    }
});
