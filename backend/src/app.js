const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const authRoutes = require("./routes/auth.routes");
const foodRoutes = require("./routes/food.routes");
const orderRoutes = require("./routes/order.routes");
const partnerRoutes = require("./routes/partner.routes");
const adminRoutes = require("./routes/admin.routes");
const { router: passwordRoutes, requireValidEmail } = require("./routes/password.routes");

const app = express();

const allowedOrigins = [
    "https://foodie-lilac-one.vercel.app",
    "https://foodie-janki7.vercel.app",
    "http://localhost:5173",
    "http://localhost:3000",
    process.env.CLIENT_URL
].filter(Boolean).map(origin => origin.replace(/\/+$/, ""));

const corsOptions = {
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            console.log("Blocked CORS origin:", origin);
            callback(new Error("Not allowed by CORS"));
        }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
};

app.use(cors(corsOptions));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// TEST ROUTE
app.get("/", (req, res) => {
    res.send("Food Ordering API is running");
});

// FORGOT PASSWORD
app.use("/api/password", passwordRoutes);

// NEW ACCOUNTS MUST USE VALID EMAIL ADDRESSES
app.post(["/api/auth/register", "/api/auth/food-partner/register"], requireValidEmail);

// USER PROFILE
app.use("/api/profile", require("./routes/profile.routes"));
app.use("/api/partner-profile", require("./routes/partner-profile.routes"));

// AUTHENTICATION ROUTES
app.use("/api/auth", authRoutes);

// FOOD PARTNER APPROVAL STATUS AND GOOGLE SIGN-IN
app.use("/api/partner", partnerRoutes);

// ADMIN ROUTES
app.use("/api/admin", adminRoutes);

// FOOD ROUTES
app.use("/api/food", foodRoutes);

// ORDER ROUTES
app.use("/api/orders", orderRoutes);

module.exports = app;