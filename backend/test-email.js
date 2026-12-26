require("dotenv").config();
const { sendPartnerStatusEmail } = require("./src/services/email.service");

sendPartnerStatusEmail({
    name: "Test",
    email: process.env.EMAIL_FROM, // sends to yourself
    status: "approved"
})
    .then(() => console.log("SENT: Brevo accepted the email"))
    .catch((error) => console.log("FAILED:", error.message));