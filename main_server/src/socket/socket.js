import { Server } from 'socket.io';
import http from "http";
import app from "../app.js";
import { socketAuthMiddleware } from "../middlewares/socket.middleware.js";
import cookieParser from 'cookie-parser';
import axios from 'axios';

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: true,
        credentials: true
    }
});

io.engine.use(cookieParser());
io.use(socketAuthMiddleware);

const AI_SERVER_URL = process.env.AI_SERVER_URL + '/api/v2/interview';

io.on('connection', (socket) => {
    const userId = socket.user._id;
    let pendingAnswerResult;
    let work = Promise.resolve();

    // Finish an in-flight answer before processing the next event or disconnect.
    function onInterviewEvent(event, handler) {
        socket.on(event, payload => {
            work = work.then(() => handler(payload ?? {}));
        });
    }

    onInterviewEvent('start-interview', async () => {
        try {
            if (!socket.currentInterviewId) {
                const generateResponse = await axios.post(`${AI_SERVER_URL}/generate/${userId}`);
                socket.currentInterviewId = generateResponse.data.data.interview._id;
            }
            if (!socket.connected) return;
            const interviewId = socket.currentInterviewId;
            const room = `interview:${interviewId}`;
            await socket.join(room);

            const nextQuestionResponse = await axios.post(
                `${AI_SERVER_URL}/${interviewId}/next-question`
            );
            const questionData = nextQuestionResponse.data.data;

            io.to(room).emit('interview-started', { interviewId });
            io.to(room).emit('question', questionData);
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    onInterviewEvent('submit-answer', async ({ interviewId, message }) => {
        try {
            if (!interviewId || interviewId !== socket.currentInterviewId) throw new Error('No active interview on this connection.');
            const room = `interview:${interviewId}`;

            // A retry after next-question fails must not save the answer twice.
            if (!pendingAnswerResult) {
                const response = await axios.post(`${AI_SERVER_URL}/${interviewId}/respond`, { message });
                pendingAnswerResult = response.data.data;
            }

            const nextQuestionResponse = await axios.post(
                `${AI_SERVER_URL}/${interviewId}/next-question`
            );
            const questionData = nextQuestionResponse.data.data;

            io.to(room).emit('answer-result', pendingAnswerResult);
            pendingAnswerResult = null;

            if (questionData.done) {
                io.to(room).emit('all-questions-done');
            } else {
                io.to(room).emit('question', questionData);
            }
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    onInterviewEvent('finish-interview', async ({ interviewId }) => {
        try {
            if (!interviewId || interviewId !== socket.currentInterviewId) throw new Error('No active interview on this connection.');
            const room = `interview:${interviewId}`;

            const evaluateResponse = await axios.post(`${AI_SERVER_URL}/${interviewId}/evaluate`);
            const result = evaluateResponse.data.data;

            socket.currentInterviewId = null;
            pendingAnswerResult = null;

            io.to(room).emit('interview-result', result);
            await socket.leave(room);
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    socket.on("connect_error", (err) => {
        console.log("Connection error:", err);
    });

    onInterviewEvent("disconnect", async () => {
        console.log("Disconnected:", userId);

        if (socket.currentInterviewId) {
            try {
                const room = `interview:${socket.currentInterviewId}`;
 
                const evaluateResponse = await axios.post(
                    `${AI_SERVER_URL}/${socket.currentInterviewId}/evaluate`
                );
                const result = evaluateResponse.data.data;
 
                io.to(room).emit('interview-result', result);
            } catch (error) {
                console.log('Auto-finish on disconnect failed:', error.message);
            }
        }
    });
})

export { io, server };
