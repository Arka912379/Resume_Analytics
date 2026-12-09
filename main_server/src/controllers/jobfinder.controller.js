import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { ApiError } from '../utils/apiError.js';
import axios from 'axios';
import mongoose from 'mongoose';
import User from '../models/user.model.js';

const AI_SERVER_URL = process.env.AI_SERVER_URL + '/api/v2/job-finder';

const findJobsForUser = asyncHandler(async (req, res) => {
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ApiError(400, 'Invalid userId');
    }

    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    const response = await axios.post(`${AI_SERVER_URL}/${userId}/find-jobs`, {}, { validateStatus: () => true });
    if (response.status < 200 || response.status >= 300) {
        throw new ApiError(response.status, response.data?.message || 'Could not find matching jobs.');
    }
    return res.json(new ApiResponse(200, response.data.data, 'Job recommendations retrieved.'));
})

export { findJobsForUser };
