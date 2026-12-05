import { create } from "zustand";
import api from "../api/api.js";

let activeUpload;

const useResumeStore = create((set) => ({
    loading: false,
    error: null,
    resumeData: null,
    parseResume: async (resumeFile, { signal } = {}) => {
        const request = Symbol();
        activeUpload = request;
        set({ loading: true, error: null, resumeData: null });
        try {
            const formData = new FormData();
            formData.append("resume", resumeFile);
            const { data } = await api.patchForm("/api/v1/resume/parse", formData, { signal });
            const resume = data?.data?.resume;
            if (!resume?._id || !Number.isFinite(resume.atsScore)) {
                throw new Error("The server did not confirm the resume upload.");
            }
            if (activeUpload === request) set({ resumeData: data, isResumeUploaded: true });
            return resume;
        } catch (error) {
            if (activeUpload === request && !signal?.aborted) {
                set({ error: error.response?.data?.message || error.message, resumeData: null });
            }
            throw error;
        } finally {
            if (activeUpload === request) set({ loading: false });
        }
    },
    isResumeUploaded: false,
    checkResumeUpload: async () => {
        set({ loading: true, error: null, isResumeUploaded: false });
        try {
            const response = await api.get("/api/v1/resume/check");
            if (response.status === 200) {
                set({ isResumeUploaded: response.data.data === true });
            } else {
                set({ error: "Failed to check resume upload status" });
            }
        } catch (error) {
            set({ error: error.message, isResumeUploaded: false });
        } finally {
            set({ loading: false });
        }
    },
    reset: () => {
        activeUpload = undefined;
        set({ loading: false, error: null, resumeData: null, isResumeUploaded: false });
    },
}));

export default useResumeStore;
