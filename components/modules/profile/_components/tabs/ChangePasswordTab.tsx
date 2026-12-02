"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, X } from "lucide-react";
import { FieldError } from "@/components/ui";
import { Button } from "@/components/ui/button/Button";
import { useChangeMyPasswordMutation } from "@/featured/profile/profileApiSlice";
import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import { getPasswordError, PASSWORD_RULES } from "@/lib/validation/password";

import { PasswordField } from "../shared/PasswordField";
import { Section } from "../shared/Section";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };

export default function ChangePasswordTab() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<typeof EMPTY>>({});
  const [changePassword, { isLoading }] = useChangeMyPasswordMutation();

  const set = (key: keyof typeof EMPTY) => (value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Partial<typeof EMPTY> = {};
    if (!values.currentPassword)
      next.currentPassword = "Enter your current password";
    const policy = getPasswordError(values.newPassword);
    if (policy) next.newPassword = policy;
    else if (values.newPassword === values.currentPassword) {
      next.newPassword = "Choose a password different from the current one";
    }
    if (values.confirmPassword !== values.newPassword) {
      next.confirmPassword = "Passwords do not match";
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    try {
      await changePassword(values).unwrap();
      setValues(EMPTY);
      toast.success("Password changed. Use the new one next time you sign in.");
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not change the password.");
      // The one failure worth pinning to a field.
      if (/current password/i.test(message)) {
        setErrors({ currentPassword: message });
      } else {
        toast.error(message);
      }
    }
  };

  return (
    <form onSubmit={submit} className="max-w-xl space-y-6" noValidate>
      <Section
        title="Change your password"
        desc="You will need your current password. Other admins cannot see or change it."
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <PasswordField
              label="Current password"
              value={values.currentPassword}
              onChange={set("currentPassword")}
            />
            {errors.currentPassword && (
              <FieldError>{errors.currentPassword}</FieldError>
            )}
          </div>

          <div className="space-y-1.5">
            <PasswordField
              label="New password"
              value={values.newPassword}
              onChange={set("newPassword")}
            />
            {/* Live requirement chips — the same policy the server enforces. */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {PASSWORD_RULES.map((rule) => {
                const ok = rule.test(values.newPassword);
                return (
                  <span
                    key={rule.label}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
                      ok
                        ? "bg-success/10 text-success"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {ok ? (
                      <Check className="size-3" />
                    ) : (
                      <X className="size-3" />
                    )}
                    {rule.label}
                  </span>
                );
              })}
            </div>
            {errors.newPassword && (
              <FieldError>{errors.newPassword}</FieldError>
            )}
          </div>

          <div className="space-y-1.5">
            <PasswordField
              label="Confirm new password"
              value={values.confirmPassword}
              onChange={set("confirmPassword")}
            />
            {errors.confirmPassword && (
              <FieldError>{errors.confirmPassword}</FieldError>
            )}
          </div>
        </div>
      </Section>

      <div className="flex justify-end">
        <Button type="submit" loading={isLoading} disabled={isLoading}>
          Update password
        </Button>
      </div>
    </form>
  );
}
