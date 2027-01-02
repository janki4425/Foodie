const express = require("express");
const jwt = require("jsonwebtoken");
const passport = require("../config/passport");
const getCookieOptions = require("../config/cookies");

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

const clientUrl = () =>
    (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");

// STEP 1: send the user to Google
router.get("/google", (req, res, next) => {
    const role = req.query.role === "foodPartner" ? "foodPartner" : "user";

    passport.authenticate("google", {
        scope: ["profile", "email"],
        state: role,
        session: false
    })(req, res, next);
});

// STEP 2: Google sends the user back here
router.get("/google/callback", (req, res, next) => {
    const fail = (reason) => {
        console.error("Google callback failed:", reason);
        res.redirect(`${clientUrl()}/login?googleError=1`);
    };

    passport.authenticate("google", { session: false }, (error, user, info) => {
        if (error || !user) {
            return fail(error || info);
        }

        try {
            const { account, role } = user;

            const token = jwt.sign(
                { id: account._id, role },
                process.env.JWT_SECRET,
                { expiresIn: "7d" }
            );

            res.cookie("token", token, {
                ...getCookieOptions(req),
                maxAge: 7 * 24 * 60 * 60 * 1000
            });

            res.redirect(`${clientUrl()}/${role === "foodPartner" ? "food-partner" : "customer"}`);
        } catch (err) {
            fail(err);
        }
    })(req, res, next);
});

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