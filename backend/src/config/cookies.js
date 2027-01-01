function getCookieOptions(req) {
    const forwardedProtocol = String(req.get("x-forwarded-proto") || "")
        .split(",")[0]
        .trim()
        .toLowerCase();
    const secure = req.secure || forwardedProtocol === "https";
    const proxiedByFrontend = Boolean(req.get("x-forwarded-host"));

    return {
        httpOnly: true,
        secure,
        sameSite: proxiedByFrontend ? "lax" : secure ? "none" : "lax"
    };
}

module.exports = getCookieOptions;
