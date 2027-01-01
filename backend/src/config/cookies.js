function getCookieOptions(req) {
    const forwardedProtocol = String(req.get("x-forwarded-proto") || "")
        .split(",")[0]
        .trim()
        .toLowerCase();
    const secure = req.secure || forwardedProtocol === "https";

    return {
        httpOnly: true,
        secure,
        sameSite: secure ? "none" : "lax"
    };
}

module.exports = getCookieOptions;
