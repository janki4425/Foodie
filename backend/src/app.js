const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const authRoutes = require("./routes/auth.routes");
const foodRoutes = require("./routes/food.routes");
const orderRoutes = require("./routes/order.routes");

const app = express();

const frontend_origin = process.env.frontendOrigin ;

app.use(cors({
    origin: frontend_origin,
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// TEST ROUTE
app.get("/", (req, res) => {
    res.send("Food Ordering API is running");
});

// AUTHENTICATION ROUTES
app.use("/api/auth", authRoutes);

// FOOD ROUTES
app.use("/api/food", foodRoutes);

// ORDER ROUTES
app.use("/api/orders", orderRoutes);

module.exports = app;