import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { googleLogout } from "@react-oauth/google";
import { SignOutIcon } from "@phosphor-icons/react";
import { apiUrl } from "../../api/client";
import { TOKEN_KEY } from "../../lib/auth";
import "./SignOutButton.css";

type SignOutButtonProps = {
    className?: string;
};

export function SignOutButton({ className }: 
    SignOutButtonProps) {
        const navigate = useNavigate();
        const [signingOut, setSigningOut] = useState(false);

        async function handleSignOut() {
            setSigningOut(true);
            try {
                await fetch(apiUrl("/api/auth/logout"), {
                    method: "POST"
                });
            } catch (err) {
                console.error("Sign out request failed:", err);
            } finally {
                googleLogout();
                localStorage.removeItem(TOKEN_KEY);
                navigate("/login", { replace: true });
            }
        }
        const classes = ["sign-out-button", className].filter(Boolean).join(" ");

        return (
            <button type="button" className={classes} disabled={signingOut} onClick={handleSignOut}>
                <SignOutIcon size={18} weight="bold" aria-hidden="true" />
                <span>{signingOut ? "Signing out..." : "Sign out"}</span>
            </button>
        );
    }
