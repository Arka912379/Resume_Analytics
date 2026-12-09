import { create } from "zustand";
import api from "../api/api.js";

let request;
const initial = { loading: false, error: null, analysisResult: null };

const useJobDescriptionAnalysisStore = create((set, get) => ({
    ...initial,
    analyzeJobDescription: async (jobDescription) => {
        if (get().loading) return null;
        const controller = new AbortController();
        request = controller;
        set({ loading: true, error: null, analysisResult: null });
        try {
            const { data } = await api.post("/api/v1/job-description-analysis/get-job-description-analysis",
                { jobDescription }, { signal: controller.signal });
            const analysis = data.data;
            if (!Number.isFinite(analysis?.matchScore)) throw new Error("The server returned an incomplete analysis.");
            if (controller.signal.aborted) return null;
            set({ analysisResult: analysis });
            return analysis;
        } catch (error) {
            if (!controller.signal.aborted) set({ error: error.response?.data?.message || error.message });
            return null;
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

export default useJobDescriptionAnalysisStore;
