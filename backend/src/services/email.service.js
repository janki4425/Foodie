// Sends through Brevo's web API (HTTPS), because some hosts block SMTP
async function sendPartnerStatusEmail(partner, reason) {
    const approved = partner.status === "approved";

    const text = approved
        ? `Hello ${partner.name},\n\nYour Foodie food partner account is approved. You can now log in and add your food items:\n${process.env.CLIENT_URL}/login\n\nTeam Foodie`
        : `Hello ${partner.name},\n\nYour Foodie food partner registration was not approved.${reason ? `\nReason: ${reason}` : ""}\n\nTeam Foodie`;

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
            "api-key": process.env.BREVO_API_KEY,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            sender: { name: "Foodie", email: process.env.EMAIL_FROM },
            to: [{ email: partner.email, name: partner.name }],
            subject: approved ? "Your Foodie account is approved" : "Your Foodie registration",
            textContent: text
        }),
        signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
        throw new Error(`Brevo ${response.status}: ${await response.text()}`);
    }
}

module.exports = { sendPartnerStatusEmail };