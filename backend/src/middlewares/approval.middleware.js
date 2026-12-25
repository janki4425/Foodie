const bcrypt = require("bcryptjs");
const FoodPartner = require("../models/foodpartner.model");

const MESSAGES = {
    pending: "Your account is waiting for admin approval.",
    rejected: "Your registration was not approved."
};

// Runs before the food partner login controller
async function blockUnapprovedLogin(req, res, next) {
    try {
        const { email, password } = req.body || {};

        if (typeof email !== "string" || typeof password !== "string") {
            return next();
        }

        // lean() reads the stored value without filling in defaults
        const partner = await FoodPartner.findOne({ email }).lean();

        // Reveal the status only to someone who knows the password
        if (
            partner?.password &&
            MESSAGES[partner.status] &&
            await bcrypt.compare(password, partner.password)
        ) {
            return res.status(403).json({ message: MESSAGES[partner.status] });
        }

        next();
    } catch (error) {
        next(error);
    }
}

// Runs after authFoodPartnerMiddleware on partner-only routes
async function requireApproved(req, res, next) {
    try {
        const partner = await FoodPartner.findById(req.foodPartner._id).lean();

        if (!partner || MESSAGES[partner.status]) {
            return res.status(403).json({
                message: MESSAGES[partner?.status] || "Account not found"
            });
        }

        next();
    } catch (error) {
        next(error);
    }
}

module.exports = { blockUnapprovedLogin, requireApproved };