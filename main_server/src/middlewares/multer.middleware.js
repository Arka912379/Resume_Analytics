import multer from 'multer';
import { ApiError } from '../utils/apiError.js';

const storage = multer.memoryStorage();
export const upload = multer({ storage });

const readPhoto = multer({ storage, limits: { fileSize: 5 * 1024 * 1024, fields: 8, files: 1 } }).single('profilePhoto');

export function uploadProfilePhoto(req, res, next) {
    readPhoto(req, res, (error) => {
        if (error?.code === 'LIMIT_FILE_SIZE') return next(new ApiError(413, 'Choose a photo of 5 MB or smaller.'));
        if (error instanceof multer.MulterError) return next(new ApiError(400, error.message));
        next(error);
    });
}
