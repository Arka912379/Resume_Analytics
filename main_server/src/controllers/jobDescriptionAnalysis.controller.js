import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { ApiError } from '../utils/apiError.js';
import axios from 'axios';
import mongoose from 'mongoose';
import User from '../models/user.model.js';

function analysisEndpoint(userId) {
    const base = process.env.AI_SERVER_URL?.trim() ||
        (process.env.NODE_ENV !== 'production' ? 'http://127.0.0.1:5000' : '');
    const url = URL.parse(`api/v2/job-description-analysis/jd/${userId}`, base.replace(/\/+$/, '') + '/');
    if (!url || !['http:', 'https:'].includes(url.protocol)) {
        throw new ApiError(503, 'The job description analysis service is not configured.');
    }
    return url.href;
}

const jobDescriptionAnalysis = asyncHandler(async (req, res) => {
    const userId = req.user._id; 
    const { jobDescription } = req.body;

    if(!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ApiError(400, 'Invalid userId');
    }

    if(!jobDescription) {
        throw new ApiError(400, 'Job description is required');
    }

    const user = await User.findById(userId);
    if(!user) {
        throw new ApiError(404, 'User not found');
    }

    const endpoint = analysisEndpoint(userId);
    const response = await axios.post(endpoint, { jobDescription }, { validateStatus: () => true }).catch(() => {
        throw new ApiError(503, 'The analysis service is unavailable. Please try again shortly.');
    });
    if (response.status < 200 || response.status >= 300) {
        throw new ApiError(response.status, response.data?.message || 'Could not analyze the job description.');
    }
    return res.json(new ApiResponse(200, response.data.data, 'Job description analysis completed.'));
})

export { jobDescriptionAnalysis };
