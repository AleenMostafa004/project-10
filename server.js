
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");
const http = require("http");

const connect = require("./utils/connect");

const app = express();
const server = http.createServer(app);

// ========================================
// Socket.IO
// ========================================

const initializeSocket = require("./config/socket");

const io = initializeSocket(server);

app.set("io", io);

// ========================================
// Middlewares
// ========================================

app.use(cors());

// Helmet Security + Cloudinary Images

app.use(
    helmet({
        crossOriginResourcePolicy: {
            policy: "cross-origin"
        },

        contentSecurityPolicy: {
            useDefaults: true,
            directives: {
                "img-src": [
                    "'self'",
                    "data:",
                    "blob:",
                    "https://res.cloudinary.com"
                ]
            }
        }
    })
);

app.use(express.json());

app.use(morgan("dev"));

// ========================================
// Test Route
// ========================================

app.get("/api/get/he", (req, res) => {
    console.log("TEST ROUTE REACHED");

    res.status(200).send("SERVER IS WORKING");
});

// ========================================
// Frontend
// ========================================

app.use(
    express.static(
        path.join(__dirname, "../public")
    )
);

// ========================================
// API Routes
// ========================================

const itemRoutes = require("./routes/itemroutes");

app.use("/api/items", itemRoutes);

// ========================================
// Error Handler
// ========================================

const errorHandler = require("./middlewares/errorHandler");

app.use(errorHandler);

// ========================================
// Database + Server
// ========================================

connect()
    .then(() => {

        const PORT = process.env.PORT || 4000;

        server.listen(PORT, () => {
            console.log(`Server is Running ${PORT}`);
        });

    })
    .catch((error) => {

        console.error(
            "Database Connection Error:",
            error
        );

    });
