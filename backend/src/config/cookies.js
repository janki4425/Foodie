
function getCookieOptions(req) {
    const forwardedProtocol = String(req.get("x-forwarded-proto") || "")
        .split(",")[0]
        .trim()
        .toLowerCase();

    const secure = req.secure || forwardedProtocol === "https";

    return {
        httpOnly: true,
        secure: secure,
        sameSite: secure ? "none" : "lax",
        path: "/"
    };
}

module.exports = getCookieOptions;
