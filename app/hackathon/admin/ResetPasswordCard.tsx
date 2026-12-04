"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/errorMessage";
import { plural } from "@/lib/plural";
import { passwordErrorMessage } from "@/lib/password";

type Issued = { tempPassword: string; sessionsRevoked: number };

export function ResetPasswordCard() {
  const adminResetPassword = useMutation(api.users.adminResetPassword);
  const [username, setUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [issued, setIssued] = useState<Issued | null>(null);

  const handleReset = async () => {
    setIsResetting(true);
    try {
      const result = await adminResetPassword({
        username: username.trim(),
        adminPassword,
      });
      setAdminPassword("");
      if (!result.success) {
        toast.error(
          result.userError.error === "RATE_LIMITED"
            ? passwordErrorMessage(result.userError)
            : "Your password is incorrect",
        );
        return;
      }
      setIssued(result);
      setUsername("");
      toast.success("Password reset");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to reset password"));
    } finally {
      setIsResetting(false);
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied");
    } catch {
      toast.error("Couldn't copy. Select the password and copy it manually");
    }
  };

  return (
    <Card className="bg-black/40 backdrop-blur-xs border-cyan-400/20">
      <CardHeader>
        <CardTitle className="text-yellow-400 font-mono">
          🔑 Reset a user&apos;s password
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!username.trim() || !adminPassword) {
              toast.error("Enter the username and your own password");
              return;
            }
            setIssued(null);
            setConfirmOpen(true);
          }}
          className="flex flex-col gap-3 md:flex-row md:items-end"
        >
          <label className="flex-1 space-y-1 text-sm">
            <span className="text-yellow-300 font-semibold">Username</span>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="off"
              placeholder="Exact username the person signs in with"
              className="bg-black/20 border-cyan-400/30 text-white placeholder:text-gray-400"
            />
          </label>
          <label className="flex-1 space-y-1 text-sm">
            <span className="text-yellow-300 font-semibold">Your password</span>
            <Input
              type="password"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="Confirm it's you"
              className="bg-black/20 border-cyan-400/30 text-white placeholder:text-gray-400"
            />
          </label>
          <Button
            type="submit"
            size="sm"
            disabled={isResetting}
            className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
          >
            {isResetting ? "Resetting..." : "Reset password"}
          </Button>
        </form>
        {issued && (
          <div
            className="rounded-lg border border-yellow-400/30 bg-yellow-400/10 p-4 space-y-2"
            role="status"
          >
            <p className="text-sm text-white">
              Temporary password (shown once). Give it to the person in private,
              and ask them to change it on their Profile after signing in.{" "}
              {plural(issued.sessionsRevoked, "session")} signed out.
            </p>
            <div className="flex items-center gap-2">
              <code className="rounded bg-black/40 px-3 py-1 font-mono text-lg text-yellow-300 select-all">
                {issued.tempPassword}
              </code>
              <Button
                size="sm"
                variant="outline"
                onClick={() => copy(issued.tempPassword)}
              >
                Copy
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIssued(null)}
                className="text-gray-400"
              >
                Hide
              </Button>
            </div>
          </div>
        )}
        <div className="text-xs text-gray-500">
          There&apos;s no email delivery, so this is how people who forgot their
          password get back in. Their current password stops working at once.
          Other admins&apos; passwords can&apos;t be reset here.
        </div>
      </CardContent>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Reset this user's password?"
        confirmLabel="Reset password"
        tone="destructive"
        onConfirm={handleReset}
      >
        <p>
          Reset the password of{" "}
          <code className="font-mono text-yellow-300">{username.trim()}</code>?
        </p>
        <p>
          Their current password stops working and they&apos;re signed out
          everywhere. You&apos;ll get a temporary password to give them. Only do
          this once you&apos;ve confirmed who is asking.
        </p>
      </ConfirmDialog>
    </Card>
  );
}
