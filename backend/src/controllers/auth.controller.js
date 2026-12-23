
    const User = require("../models/user.model");
    const FoodPartner = require("../models/foodpartner.model");

    const bcrypt = require("bcryptjs");
    const jwt = require("jsonwebtoken");

    // CUSTOMER REGISTRATION
    async function registerUser(req, res) {
        try {
            const { name, email, password } = req.body;

            if (!name || !email || !password) {
                return res.status(400).json({
                    message: "All fields are required"
                });
            }

            if (password.length < 6) {
                return res.status(400).json({
                    message: "Password must be at least 6 characters"
                });
            }

            const existingUser = await User.findOne({ email });

            if (existingUser) {
                return res.status(409).json({
                    message: "User already registered"
                });
            }

            const hashedPassword = await bcrypt.hash(password, 10);

            const user = await User.create({
                name,
                email,
                password: hashedPassword
            });

            res.status(201).json({
                message: "User registered successfully",
                user: {
                    _id: user._id,
                    name: user.name,
                    email: user.email
                }
            });

        } catch (error) {
            res.status(500).json({
                message: "Registration failed",
                error: error.message
            });
        }
    }


    // CUSTOMER LOGIN
    async function loginUser(req, res) {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                return res.status(400).json({
                    message: "Email and password are required"
                });
            }

            const user = await User.findOne({ email });

            if (!user) {
                return res.status(401).json({
                    message: "Invalid email or password"
                });
            }

            const isPasswordCorrect = await bcrypt.compare(
                password,
                user.password
            );

            if (!isPasswordCorrect) {
                return res.status(401).json({
                    message: "Invalid email or password"
                });
            }

            const token = jwt.sign(
                {
                    id: user._id,
                    role: "user"
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: "7d"
                }
            );

            res.cookie("token", token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                maxAge: 7 * 24 * 60 * 60 * 1000
            });

            res.status(200).json({
                message: "User logged in successfully",
                user: {
                    _id: user._id,
                    email: user.email,
                    name: user.name
                }
            });

        } catch (error) {
            res.status(500).json({
                message: "Login failed",
                error: error.message
            });
        }
    }


    // FOOD PARTNER REGISTRATION
    async function registerFoodPartner(req, res) {
        try {
            const { name, email, password } = req.body;

            if (!name || !email || !password) {
                return res.status(400).json({
                    message: "All fields are required"
                });
            }

            if (password.length < 6) {
                return res.status(400).json({
                    message: "Password must be at least 6 characters"
                });
            }

            const existingPartner = await FoodPartner.findOne({ email });

            if (existingPartner) {
                return res.status(409).json({
                    message: "Food partner already registered"
                });
            }

            const hashedPassword = await bcrypt.hash(password, 10);

            const foodPartner = await FoodPartner.create({
                name,
                email,
                password: hashedPassword
            });

            res.status(201).json({
                message: "Food partner registered successfully",
                foodPartner: {
                    _id: foodPartner._id,
                    name: foodPartner.name,
                    email: foodPartner.email
                }
            });

        } catch (error) {
            res.status(500).json({
                message: "Food partner registration failed",
                error: error.message
            });
        }
    }


    // FOOD PARTNER LOGIN
    async function loginFoodPartner(req, res) {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                return res.status(400).json({
                    message: "Email and password are required"
                });
            }

            const foodPartner = await FoodPartner.findOne({ email });

            if (!foodPartner) {
                return res.status(401).json({
                    message: "Invalid email or password"
                });
            }

            const isPasswordCorrect = await bcrypt.compare(
                password,
                foodPartner.password
            );

            if (!isPasswordCorrect) {
                return res.status(401).json({
                    message: "Invalid email or password"
                });
            }

            const token = jwt.sign(
                {
                    id: foodPartner._id,
                    role: "foodPartner"
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: "7d"
                }
            );

            res.cookie("token", token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                maxAge: 7 * 24 * 60 * 60 * 1000
            });

            res.status(200).json({
                message: "Food partner logged in successfully",
                user: {
                    _id: foodPartner._id,
                    email: foodPartner.email,
                    name: foodPartner.name
                }
            });

        } catch (error) {
            res.status(500).json({
                message: "Food partner login failed",
                error: error.message
            });
        }
    }


    // LOGOUT
    function logoutUser(req, res) {
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });

        res.status(200).json({
            message: "Logged out successfully"
        });
    }


    function logoutFoodPartner(req, res) {
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });

        res.status(200).json({
            message: "Food partner logged out successfully"
        });
    }
    // GET CURRENTLY LOGGED-IN USER
    async function getCurrentUser(req, res) {
        try {
            const token = req.cookies.token;

            if (!token) {
                return res.status(401).json({
                    message: "User is not logged in"
                });
            }

            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET
            );

            let user;

            if (decoded.role === "user") {
                user = await User.findById(decoded.id).select("-password");
            }
            else if (decoded.role === "foodPartner") {
                user = await FoodPartner.findById(decoded.id).select("-password");
            }
            else {
                return res.status(401).json({
                    message: "Invalid user role"
                });
            }

            if (!user) {
                return res.status(401).json({
                    message: "User not found"
                });
            }

            res.status(200).json({
                user: user,
                role: decoded.role
            });

        } catch (error) {
            res.status(401).json({
                message: "Invalid or expired token"
            });
        }
    }


    module.exports = {
        registerUser,
        loginUser,
        logoutUser,
        registerFoodPartner,
        loginFoodPartner,
        logoutFoodPartner,
        getCurrentUser
    };
