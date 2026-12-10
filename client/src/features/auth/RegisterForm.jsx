import { useState } from "react";
import { LuUserPlus } from "react-icons/lu";
import { Link, useNavigate } from "react-router-dom";
import { Alert } from "../../components/common/Alert.jsx";
import { Button } from "../../components/common/Button.jsx";
import { InputField } from "../../components/common/InputField.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { getApiErrorMessage } from "../../utils/errorMessage.js";

function detectBrowserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function RegisterForm() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [timezone, setTimezone] = useState(detectBrowserTimezone);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await register({ name, email, password, timezone });
      navigate("/");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to create account"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Alert message={error} />
      <InputField
        id="register-name"
        label="Full name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Aarav Sharma"
        autoComplete="name"
        minLength={2}
        required
      />
      <InputField
        id="register-email"
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="student@example.com"
        autoComplete="email"
        required
      />
      <InputField
        id="register-password"
        label="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Minimum 8 characters"
        autoComplete="new-password"
        minLength={8}
        required
      />
      <InputField
        id="register-timezone"
        label="Timezone"
        value={timezone}
        onChange={(e) => setTimezone(e.target.value)}
        placeholder="UTC"
        required
      />
      <Button
        type="submit"
        icon={LuUserPlus}
        disabled={submitting}
        className="w-full"
      >
        {submitting ? "Creating account..." : "Create account"}
      </Button>
      <p className="text-center text-[13px] text-[var(--muted)]">
        Already registered?{" "}
        <Link to="/login" className="font-bold text-[var(--cocoa)] hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
