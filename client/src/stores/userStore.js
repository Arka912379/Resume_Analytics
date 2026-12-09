import { create } from "zustand";
import { signOut } from "firebase/auth";
import api from "../api/api.js";
import { auth } from "../lib/firebase.js";
import { getActivityHistory, getDashboardMetrics } from "../services/dashboardApi.js";
import useResumeStore from "./resumeStore.js";
import useJobFinderStore from "./jobFinderStore.js";
import useJobDescriptionAnalysisStore from "./jobDiscriptionAnalysisStore.js";

// Requests live for the account session, so two navigations can await the same read.
let session = new AbortController();
const pending = new Map();
export const sessionChanges = typeof window !== "undefined" && "BroadcastChannel" in window
    ? new BroadcastChannel("resume-analytic-session")
    : null;

function loadOnce(key, read, useCached = true) {
    const cached = useUserStore.getState()[key];
    if (useCached && cached !== null) return Promise.resolve(cached);
    if (pending.has(key)) return pending.get(key);

    const { signal } = session;
    const request = read(signal).then((changes) => {
        signal.throwIfAborted();
        useUserStore.setState(changes);
        return changes[key];
    }).catch((error) => {
        signal.throwIfAborted();
        throw error;
    }).finally(() => {
        if (!signal.aborted) pending.delete(key);
    });
    pending.set(key, request);
    return request;
}

const useUserStore = create((set, get) => ({
    userAllData: null,
    dashboardMetrics: null,
    activityHistory: null,
    strikeDay: 0,
    streakValidUntil: 0,
    isAuthenticated: false,
    isLoading: false,
    error: null,
    refId: null,
    registrationToken: null,
    forgetUserData: null,
    forgetPasswordProcess: null,

    clearSession: () => {
        session.abort();
        session = new AbortController();
        pending.clear();
        useResumeStore.getState().reset();
        useJobFinderStore.getState().reset();
        useJobDescriptionAnalysisStore.getState().reset();
        set({
            userAllData: null, dashboardMetrics: null, activityHistory: null,
            isAuthenticated: false, strikeDay: 0, streakValidUntil: 0, refId: null, registrationToken: null,
            forgetUserData: null, forgetPasswordProcess: null, error: null,
        });
    },

    sessionChanged: () => {
        get().clearSession();
        sessionChanges?.postMessage("changed");
    },

    updateProfile: async (profile, photo, removePhoto) => {
        const form = new FormData();
        for (const field of ["fullName", "mobile", "dob", "gender", "bio"]) form.set(field, profile[field]);
        if (photo) form.set("profilePhoto", photo);
        if (removePhoto) form.set("removePhoto", "true");
        const { data } = await api.patchForm("/api/v1/auth/profile", form);
        if (get().userAllData?._id === data.data._id) set({ userAllData: data.data });
    },

    logout: async () => {
        await api.post("/api/v1/auth/logout", {}, { skipFirebaseAuth: true, timeout: 15000 });
        await signOut(auth);
        get().sessionChanged();
    },

    fetchUser: () => loadOnce("userAllData", async (signal) => {
        await auth.authStateReady();
        signal.throwIfAborted();
        const { data } = await api.get("/api/v1/auth/getuser", { signal, timeout: 15000 });
        const { userData, strikeday, streakValidUntil } = data.data;
        if (!userData?._id) throw new Error("Unable to load your profile.");
        return { userAllData: userData, strikeDay: strikeday, streakValidUntil, isAuthenticated: true };
    }),

    refreshStreak: () => loadOnce("strikeDay", async (signal) => {
        const { data } = await api.get("/api/v1/dashboard/strike-count-update", { signal, timeout: 15000 });
        return { strikeDay: data.data, streakValidUntil: data.streakValidUntil };
    }, Date.now() < get().streakValidUntil),

    fetchDashboardMetrics: () => loadOnce("dashboardMetrics", async (signal) => ({
        dashboardMetrics: await getDashboardMetrics(signal),
    })),

    fetchActivityHistory: () => loadOnce("activityHistory", async (signal) => ({
        activityHistory: await getActivityHistory(signal),
    })),

    resumeUploaded: (userId) => {
        const user = get().userAllData;
        if (!user || user._id !== userId) return;
        set({ userAllData: { ...user, needsResumeUpload: false }, dashboardMetrics: null, activityHistory: null });
    },

    login: async (email, password) => {
        await api.post("/api/v1/auth/login", { email, password }, { skipFirebaseAuth: true });
        // A restored Firebase identity takes precedence over a password session on the API.
        await signOut(auth);
        get().sessionChanged();
    },

    checkEmailAvailability: async (email) => {
        const { data } = await api.post("/api/v1/auth/check-email", { email }, { timeout: 15000 });
        if (typeof data.data !== "boolean") throw new Error("Could not check your email. Please try again.");
        return data.data;
    },

    sendOtp: async (email) => {
        set({ refId: null, registrationToken: null });
        const { data } = await api.post("/api/v1/auth/send-email", { email }, { skipFirebaseAuth: true });
        set({ refId: data.data.referenceCode });
    },

    checkOTP: async (otp) => {
        const { data } = await api.post("/api/v1/auth/check-otp", { referenceCode: get().refId, otp }, { skipFirebaseAuth: true });
        if (!data.data?.registrationToken) throw new Error("Email verification failed.");
        set({ registrationToken: data.data.registrationToken });
        return true;
    },

    register: async ({ fullName, email, password, profilePhoto, viaGoogle }) => {
        const form = new FormData();
        form.set("fullName", fullName.trim());
        form.set("email", email);
        form.set("password", password);
        if (profilePhoto) form.set("profilePhoto", profilePhoto);
        if (!viaGoogle) {
            const token = get().registrationToken;
            if (!token) throw new Error("Verify your email before registering.");
            form.set("registrationToken", token);
        }
        await api.postForm("/api/v1/auth/register", form, { skipFirebaseAuth: !viaGoogle });
        if (!viaGoogle) await signOut(auth);
        get().sessionChanged();
    },

    findUserDataForForgetPassword: async (email) => {
        try {
            set({ isLoading: true, error: null, forgetUserData: null });
            const response = await api.post("/api/v1/auth/find-data-forget", { email });
            set({ forgetUserData: response.data.data });
        } catch (error) {
            set({ forgetUserData: null, error: error.message });
            throw error;
        } finally {
            set({ isLoading: false });
        }
    },
    forgetPassword: async (email, newPassword) => {
        try {
            set({ isLoading: true, error: null, forgetPasswordProcess: null });
            const response = await api.post("/api/v1/auth/forget-passowrd", { email, newPassword });
            set({ forgetPasswordProcess: response.status === 200 });
        } catch (error) {
            set({ forgetPasswordProcess: false, error: error.message });
            throw error;
        } finally {
            set({ isLoading: false });
        }
    },
}))

export default useUserStore;
