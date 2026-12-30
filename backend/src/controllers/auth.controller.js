const User = require("../models/user.model");
const FoodPartner = require("../models/foodpartner.model");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const isProduction = process.env.NODE_ENV === "production";

// Vercel and Render are different sites, so production needs sameSite "none"
const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax"
};

const MODELS = { user: User, foodPartner: FoodPartner };
const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s])\S{8,64}$/;
const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

function register(Model, key, label) {
    return async (req, res) => {
        try {
            const name = String(req.body.name || "").trim();
            const email = normalizeEmail(req.body.email);
            const password = String(req.body.password || "");

            if (!name || !email || !password) {
                return res.status(400).json({ message: "All fields are required" });
            }

            if (!STRONG_PASSWORD.test(password)) {
                return res.status(400).json({
                    message: "Password must be 8-64 characters with uppercase, lowercase, number and special character"
                });
            }

            if (await Model.findOne({ email })) {
                return res.status(409).json({ message: `${label} already registered with this email` });
            }

            const details = {};

            if (Model === FoodPartner) {
                details.restaurantName = String(req.body.restaurantName || "").trim();

                if (!details.restaurantName) {
                    return res.status(400).json({ message: "Restaurant name is required" });
                }
            }

            const hashedPassword = await bcrypt.hash(password, 10);
            const account = await Model.create({ name, email, password: hashedPassword, ...details });

            res.status(201).json({
                message: `${label} registered successfully. Please log in.`,
                [key]: { _id: account._id, name: account.name, email: account.email }
            });
        } catch (error) {
            console.error(`${label} registration error:`, error);
            res.status(500).json({ message: "Registration failed" });
        }
    };
}

function login(Model, role, label) {
    return async (req, res) => {
        try {
            const email = normalizeEmail(req.body.email);
            const password = String(req.body.password || "");

            if (!email || !password) {
                return res.status(400).json({ message: "Email and password are required" });
            }

            const account = await Model.findOne({ email });
            const isValid = account && account.password &&
                await bcrypt.compare(password, account.password);

            if (!isValid) {
                return res.status(401).json({
                    message: account
                        ? "Incorrect password. Please try again."
                        : "No account was found with this email."
                });
            }

            const token = jwt.sign(
                { id: account._id, role },
                process.env.JWT_SECRET,
                { expiresIn: "7d" }
            );

            res.cookie("token", token, {
                ...cookieOptions,
                maxAge: 7 * 24 * 60 * 60 * 1000
            });

            res.status(200).json({
                message: `${label} logged in successfully`,
                user: { _id: account._id, email: account.email, name: account.name },
                approvalStatus: role === "foodPartner" ? account.status : undefined
            });
        } catch (error) {
            console.error(`${label} login error:`, error);
            res.status(500).json({ message: "Login failed" });
        }
    };
}

function logout(label) {
    return (req, res) => {
        res.clearCookie("token", cookieOptions);
        res.status(200).json({ message: `${label} logged out successfully` });
    };
}

async function getCurrentUser(req, res) {
    try {
        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({ message: "User is not logged in" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const Model = MODELS[decoded.role];

        if (!Model) {
            return res.status(401).json({ message: "Invalid user role" });
        }

        const user = await Model.findById(decoded.id).select("-password");

        if (!user) {
            return res.status(401).json({ message: "User not found" });
        }

        res.status(200).json({ user, role: decoded.role });
    } catch (error) {
        res.status(401).json({ message: "Invalid or expired token" });
    }
}
module.exports = {
    registerUser: register(User, "user", "User"),
    loginUser: login(User, "user", "User"),
    logoutUser: logout("User"),

    registerFoodPartner: register(FoodPartner, "foodPartner", "Food partner"),
    loginFoodPartner: login(FoodPartner, "foodPartner", "Food partner"),
    logoutFoodPartner: logout("Food partner"),

    getCurrentUser
};