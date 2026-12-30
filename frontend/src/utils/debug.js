const DEBUG_ENABLED =
    import.meta.env.DEV ||
    import.meta.env.VITE_DEBUG === "true";

function log(scope, level, message, details) {
    if (!DEBUG_ENABLED) return;

    const prefix = `[Foodie:${scope}]`;
    const args = details === undefined
        ? [prefix, message]
        : [prefix, message, details];

    console[level](...args);
}

export const debug = {
    log: (scope, message, details) => log(scope, "debug", message, details),
    warn: (scope, message, details) => log(scope, "warn", message, details),
    error: (scope, message, details) => log(scope, "error", message, details),
    checkApiUrl: (scope, apiUrl) => {
        if (!apiUrl) {
            log(scope, "error", "VITE_API_URL is not configured");
            return false;
        }

        try {
            new URL(apiUrl);
            log(scope, "log", "API URL configuration is valid", apiUrl);
            return true;
        } catch {
            log(scope, "error", "VITE_API_URL is invalid", apiUrl);
            return false;
        }
    }
};
