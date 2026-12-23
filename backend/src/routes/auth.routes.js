const express = require("express");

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