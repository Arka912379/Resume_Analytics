
import "./src/configs/env.js";
import app from "./src/app.js";
import connectDB from "./src/db/db.js";
import { server } from "./src/socket/socket.js";

const PORT = process.env.PORT || 8000;

connectDB()
    .then(() => {
        server.on("error", (err) => {
            console.error("Server error:", err);
            process.exit(1);
        });

        server.listen(PORT, "0.0.0.0", () => {
            console.log("Server running on port", PORT);
        });
    })
    .catch((err) => {
        console.error("Connection failed:", err?.message);
        process.exit(1);
    });
