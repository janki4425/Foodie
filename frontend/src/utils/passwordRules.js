// [label, test] pairs shown under the password box
export const PASSWORD_RULES = [
    ["At least 8 characters", (p) => p.length >= 8],
    ["One capital letter", (p) => /[A-Z]/.test(p)],
    ["One small letter", (p) => /[a-z]/.test(p)],
    ["One number", (p) => /[0-9]/.test(p)],
    ["One special character (!@#$ etc.)", (p) => /[^A-Za-z0-9\s]/.test(p)],
    ["No spaces", (p) => p.length > 0 && !/\s/.test(p)]
];

export const isStrong = (password) => PASSWORD_RULES.every(([, test]) => test(password));