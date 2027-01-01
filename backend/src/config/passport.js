const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;

const User = require("../models/user.model");
const FoodPartner = require("../models/foodpartner.model");

const callbackURL = process.env.GOOGLE_CALLBACK_URL
    || (process.env.NODE_ENV === "production"
        ? "https://foodie-lilac-one.vercel.app/api/auth/google/callback"
        : "http://localhost:3000/api/auth/google/callback");

passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            callbackURL,
            passReqToCallback: true
        },
        async (req, accessToken, refreshToken, profile, done) => {
            try {
                const role = req.query.state === "foodPartner" ? "foodPartner" : "user";
                const email = profile.emails?.[0]?.value?.toLowerCase();
                const googleId = profile.id;

                if (!email) {
                    return done(null, false, { message: "Google did not provide an email address" });
                }

                const Model = role === "foodPartner" ? FoodPartner : User;
                let account = await Model.findOne({ $or: [{ googleId }, { email }] });

                if (!account) {
                    account = await Model.create({
                        name: profile.displayName || email.split("@")[0],
                        email,
                        googleId
                    });
                } else if (!account.googleId) {
                    account.googleId = googleId;
                    await account.save();
                } else if (account.googleId !== googleId) {
                    return done(null, false, { message: "This email is linked to another Google account" });
                }

                return done(null, { account, role });
            } catch (error) {
                return done(error);
            }
        }
    )
);

module.exports = passport;