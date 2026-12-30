
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// MongoDB connection cache for Vercel
let cached = global.mongoose;

if (!cached) {
    cached = global.mongoose = {
        conn: null,
        promise: null
    };
}

async function connectDB() {
    if (cached.conn) return cached.conn;

    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is missing");
    }

    if (!cached.promise) {
        cached.promise = mongoose.connect(process.env.MONGO_URI);
    }

    cached.conn = await cached.promise;
    return cached.conn;
}

// Home route
app.get("/", (req, res) => {
    res.send("ChessX Backend is Running Successfully!");
});

// Test route
app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "ChessX Backend Connected Successfully!"
    });
});

// Connect MongoDB before authentication routes
app.use("/api/auth", async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("MongoDB Error:", error.message);
        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// Authentication routes
app.use("/api/auth", require("./routes/auth"));

// Export for Vercel
module.exports = app;
