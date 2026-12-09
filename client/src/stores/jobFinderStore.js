import { create } from "zustand";
import api from "../api/api.js";

let request;
const initial = { loading: false, error: null, jobResults: null };

function applicationUrl(value) {
    try {
        const url = new URL(value);
        return ["https:", "http:"].includes(url.protocol) ? url.href : null;
    } catch {
        return null;
    }
}

const useJobFinderStore = create((set, get) => ({
    ...initial,
    findJobs: async () => {
        if (get().loading) return;
        const controller = new AbortController();
        request = controller;
        set({ loading: true, error: null });
        try {
            const { data } = await api.post("/api/v1/job-finder/find-jobs", {}, { signal: controller.signal });
            if (!Array.isArray(data.data?.jobs)) throw new Error("The server returned an incomplete job search.");
            const jobs = data.data.jobs.map(job => ({ ...job, applyUrl: applicationUrl(job.url) }));
            if (!controller.signal.aborted) set({ jobResults: { ...data.data, jobs } });
        } catch (error) {
            if (!controller.signal.aborted) set({ error: error.response?.data?.message || error.message });
        } finally {
            if (request === controller) {
                request = undefined;
                set({ loading: false });
            }
        }
    },
    reset: () => {
        request?.abort();
        request = undefined;
        set(initial);
    },
}));

export default useJobFinderStore;
