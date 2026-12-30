
const express = require("express");
const jwt = require("jsonwebtoken");
const passport = require("../config/passport");

const router = express.Router();

const {
    registerUser,
    loginUser,
    logoutUser,
    registerFoodPartner,
    loginFoodPartner,
    logoutFoodPartner,
    getCurrentUser
} = require("../controllers/auth.controller");

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
};

router.get("/google", (req, res, next) => {
    const role = req.query.role === "foodPartner" ? "foodPartner" : "user";

    return passport.authenticate("google", {
        scope: ["profile", "email"],
        state: role,
        session: false
    })(req, res, next);
});

router.get(
    "/google/callback",
    (req, res, next) => passport.authenticate("google", {
        session: false,
        failureRedirect: `${(process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "")}/login?googleError=1`
    })(req, res, next),
    (req, res) => {
        const { account, role } = req.user;
        const token = jwt.sign(
            { id: account._id, role },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.cookie("token", token, {
            ...cookieOptions,
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");
        return res.redirect(`${clientUrl}/${role === "foodPartner" ? "food-partner" : "customer"}`);
    }
);

// Customer routes
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/logout", logoutUser);

// Food partner routes
router.post("/food-partner/register", registerFoodPartner);
router.post("/food-partner/login", loginFoodPartner);
router.post("/food-partner/logout", logoutFoodPartner);

// Current logged-in user
router.get("/me", getCurrentUser);

module.exports = router;
