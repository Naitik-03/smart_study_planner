import { useState } from "react";
import { LuLogIn } from "react-icons/lu";
import { Link, useNavigate } from "react-router-dom";
import { Alert } from "../../components/common/Alert.jsx";
import { Button } from "../../components/common/Button.jsx";
import { InputField } from "../../components/common/InputField.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { getApiErrorMessage } from "../../utils/errorMessage.js";

export function LoginForm() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login({ email, password });
      navigate("/");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to sign in"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Alert message={error} />
      <InputField
        id="login-email"
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="student@example.com"
        autoComplete="email"
        required
      />
      <InputField
        id="login-password"
        label="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Enter your password"
        autoComplete="current-password"
        required
      />
      <Button
        type="submit"
        icon={LuLogIn}
        disabled={submitting}
        className="w-full"
      >
        {submitting ? "Signing in..." : "Sign in"}
      </Button>
      <p className="text-center text-[13px] text-[var(--muted)]">
        New here?{" "}
        <Link
          to="/register"
          className="font-bold text-[var(--cocoa)] hover:underline"
        >
          Create a student account
        </Link>
      </p>
    </form>
  );
}
