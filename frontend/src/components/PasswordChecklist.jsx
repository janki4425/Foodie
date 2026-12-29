import { PASSWORD_RULES } from "../utils/passwordRules";

export default function PasswordChecklist({ password }) {
    // Stay hidden until the user starts typing
    if (!password) return null;

    return (
        <ul style={{ listStyle: "none", margin: "6px 0 12px", padding: 0, fontSize: 13 }}>
            {PASSWORD_RULES.map(([label, test]) => {
                const ok = test(password);

                return (
                    <li key={label} style={{ color: ok ? "#18803a" : "#7a736b" }}>
                        {ok ? "✓" : "○"} {label}
                    </li>
                );
            })}
        </ul>
    );
}