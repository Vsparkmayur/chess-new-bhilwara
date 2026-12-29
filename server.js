const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Test API
app.get("/", (req, res) => {
    res.send("ChessX Backend is Running Successfully!");
});

app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "ChessX Backend Connected Successfully!"
    });
});

// Authentication Routes
app.use("/api/auth", require("./routes/auth"));

// MongoDB Connection and Server Start
const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected Successfully!");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`ChessX Server Running on Port ${PORT}`);
        });

    } catch (error) {
        console.error("MongoDB Connection Error:", error.message);
        process.exit(1);
    }
}

startServer();
