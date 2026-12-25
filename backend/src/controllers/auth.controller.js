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
const { OAuth2Client } = require("google-auth-library");

const googleClient = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID
);

function register(Model, key, label) {
    return async (req, res) => {
        try {
            const { name, email, password } = req.body;

            if (!name || !email || !password) {
                return res.status(400).json({ message: "All fields are required" });
            }

            if (password.length < 6) {
                return res.status(400).json({ message: "Password must be at least 6 characters" });
            }

            if (await Model.findOne({ email })) {
                return res.status(409).json({ message: `${label} already registered` });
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
                message: `${label} registered successfully`,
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
            const { email, password } = req.body;

            if (!email || !password) {
                return res.status(400).json({ message: "Email and password are required" });
            }

            const account = await Model.findOne({ email });
            const isValid = account && account.password &&
                await bcrypt.compare(password, account.password);

            if (!isValid) {
                return res.status(401).json({ message: "Invalid email or password" });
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
                user: { _id: account._id, email: account.email, name: account.name }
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
async function googleLogin(req, res) {
    try {
        const { credential } = req.body;

        if (!credential) {
            return res.status(400).json({
                message: "Google credential is required"
            });
        }

        // Verify Google ID token
        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        const googleId = payload.sub;
        const email = payload.email;
        const name = payload.name;

        if (!payload.email_verified) {
            return res.status(401).json({
                message: "Google email is not verified"
            });
        }

        // First check whether this Google account already exists
        let account = await User.findOne({ googleId });

        // If not, check whether an account with this email exists
        if (!account) {
            account = await User.findOne({ email });

            if (account) {
                // Link Google to the existing account
                if (account.googleId && account.googleId !== googleId) {
                    return res.status(409).json({
                        message: "This email is linked to another Google account"
                    });
                }

                account.googleId = googleId;
                await account.save();
            } else {
                // Create a new customer account
                account = await User.create({
                    name,
                    email,
                    googleId
                });
            }
        }

        // Generate Foodie's existing JWT token
        const token = jwt.sign(
            {
                id: account._id,
                role: "user"
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        // Set login cookie
        res.cookie("token", token, {
            ...cookieOptions,
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        return res.status(200).json({
            message: "Google login successful",
            user: {
                _id: account._id,
                name: account.name,
                email: account.email
            }
        });

    } catch (error) {
        console.error("Google login error:", error);

        return res.status(500).json({
            message: "Google authentication failed"
        });
    }
}

module.exports = {
    registerUser: register(User, "user", "User"),
    loginUser: login(User, "user", "User"),
    logoutUser: logout("User"),

    registerFoodPartner: register(FoodPartner, "foodPartner", "Food partner"),
    loginFoodPartner: login(FoodPartner, "foodPartner", "Food partner"),
    logoutFoodPartner: logout("Food partner"),

    getCurrentUser,
    googleLogin
};