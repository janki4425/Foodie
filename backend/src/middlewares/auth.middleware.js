const jwt = require("jsonwebtoken");
const FoodPartner = require("../models/foodpartner.model");
const User = require("../models/user.model");

// CUSTOMER AUTHENTICATION
async function authUserMiddleware(req, res, next) {
    try {
        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "user") {
            return res.status(403).json({
                message: "Customer access only"
            });
        }

        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(401).json({
                message: "Customer not found"
            });
        }

        req.user = user;
        next();

    } catch (error) {
        console.log("Customer authentication error:", error.message);

        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
}

// FOOD PARTNER AUTHENTICATION
async function authFoodPartnerMiddleware(req, res, next) {
    try {
        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "foodPartner") {
            return res.status(403).json({
                message: "Food partner access only"
            });
        }

        const foodPartner = await FoodPartner.findById(decoded.id);

        if (!foodPartner) {
            return res.status(401).json({
                message: "Food partner not found"
            });
        }

        req.foodPartner = foodPartner;
        next();

    } catch (error) {
        console.log("Food partner authentication error:", error.message);

        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
}

module.exports = {
    authUserMiddleware,
    authFoodPartnerMiddleware
};