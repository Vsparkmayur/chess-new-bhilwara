
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// Authentication Routes
app.use("/api/auth", require("./routes/auth"));

// Test API
app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "ChessX Backend Connected Successfully!"
    });
});

// MongoDB
mongoose.connect(process.env.MONGO_URI)
.then(() => {
    console.log("MongoDB Connected Successfully!");
})
.catch((error) => {
    console.log("MongoDB Error:", error.message);
});
 
const cors = require('cors');
app.use(cors());
    
}
// Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`ChessX Server Running on Port ${PORT}`);
});