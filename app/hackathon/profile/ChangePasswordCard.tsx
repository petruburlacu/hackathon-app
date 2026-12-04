"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/username-password";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/errorMessage";
import {
  passwordErrorMessage,
  validatePasswordChange,
  type PasswordChangeFields,
} from "@/lib/password";

const EMPTY: PasswordChangeFields = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const FIELDS: {
  name: keyof PasswordChangeFields;
  label: string;
  autoComplete: string;
}[] = [
  {
    name: "currentPassword",
    label: "Current password",
    autoComplete: "current-password",
  },
  { name: "newPassword", label: "New password", autoComplete: "new-password" },
  {
    name: "confirmPassword",
    label: "Confirm new password",
    autoComplete: "new-password",
  },
];

type Status = { kind: "success" | "error"; message: string } | null;

export function ChangePasswordCard({ username }: { username: string | null }) {
  const changePassword = useMutation(api.auth.changePassword);
  const [fields, setFields] = useState(EMPTY);
  const [errors, setErrors] = useState<
    Partial<Record<keyof PasswordChangeFields, string>>
  >({});
  const [status, setStatus] = useState<Status>(null);
  const [isSaving, setIsSaving] = useState(false);

  const fail = (message: string) => {
    setStatus({ kind: "error", message });
    toast.error(message);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    const fieldErrors = validatePasswordChange(
      fields,
      DEFAULT_MIN_PASSWORD_LENGTH,
    );
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    setIsSaving(true);
    try {
      const result = await changePassword({
        currentPassword: fields.currentPassword,
        newPassword: fields.newPassword,
        signOutOtherSessions: true,
      });
      if (result.success) {
        setFields(EMPTY);
        const message =
          "Password changed. Your other devices have been signed out.";
        setStatus({ kind: "success", message });
        toast.success(message);
        return;
      }
      const { userError } = result;
      switch (userError.error) {
        case "INVALID_CREDENTIALS":
          setErrors({ currentPassword: "Current password is incorrect" });
          fail("Current password is incorrect");
          return;
        case "NOT_LOGGED_IN":
          fail(
            "Your session has expired. Sign in again to change your password",
          );
          return;
        default:
          fail(passwordErrorMessage(userError));
      }
    } catch (error) {
      fail(getErrorMessage(error, "Failed to change password"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="bg-black/40 backdrop-blur-xs border-cyan-400/20">
      <CardHeader>
        <CardTitle className="text-yellow-400 font-mono">
          🔑 Change Password
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4 max-w-md">
          {/* Lets password managers attach the new password to the right account. */}
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={username ?? ""}
            hidden
            readOnly
          />
          {FIELDS.map(({ name, label, autoComplete }) => (
            <div key={name}>
              <label
                htmlFor={name}
                className="text-sm font-medium text-cyan-300 mb-1 block"
              >
                {label}
              </label>
              <Input
                id={name}
                name={name}
                type="password"
                autoComplete={autoComplete}
                value={fields[name]}
                onChange={(e) => {
                  setFields((prev) => ({ ...prev, [name]: e.target.value }));
                  setErrors((prev) => ({ ...prev, [name]: undefined }));
                }}
                aria-invalid={errors[name] ? true : undefined}
                aria-describedby={errors[name] ? `${name}-error` : undefined}
                placeholder={
                  name === "newPassword"
                    ? `At least ${DEFAULT_MIN_PASSWORD_LENGTH} characters`
                    : undefined
                }
                className={`bg-black/20 border-cyan-400/30 text-white placeholder:text-gray-400 ${
                  errors[name] ? "border-red-400" : ""
                }`}
              />
              {errors[name] && (
                <p id={`${name}-error`} className="mt-1 text-sm text-red-400">
                  {errors[name]}
                </p>
              )}
            </div>
          ))}
          <p className="text-xs text-gray-400">
            Changing your password signs you out on every other device. This one
            stays signed in.
          </p>
          {status && (
            <p
              role={status.kind === "error" ? "alert" : "status"}
              className={`text-sm ${status.kind === "error" ? "text-red-400" : "text-green-400"}`}
            >
              {status.kind === "success" ? "✅ " : ""}
              {status.message}
            </p>
          )}
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-yellow-400 hover:bg-yellow-500 text-black font-bold disabled:opacity-50"
          >
            {isSaving ? "Changing…" : "Change password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
