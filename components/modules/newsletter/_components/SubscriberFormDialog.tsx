"use client";

import { useState } from "react";
import { Dialog, Field, FieldError, FieldLabel, Input } from "@/components/ui";
import { Button } from "@/components/ui/button/Button";
import { getApiErrorMessage, getApiErrorStatus } from "@/lib/apiError";

import type { SubscriberCreatePayload } from "../_types/newsletter.types";

interface SubscriberFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** Rethrows the API error, so a duplicate lands on the email field. */
  onCreate: (payload: SubscriberCreatePayload) => Promise<unknown>;
  saving?: boolean;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Add one address by hand — e.g. someone who asked in person. */
export default function SubscriberFormDialog({
  open,
  onClose,
  onCreate,
  saving,
}: SubscriberFormDialogProps) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setEmail("");
    setName("");
    setError(null);
    onClose();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError("Enter a valid email address");
      return;
    }
    try {
      await onCreate({
        email: trimmed,
        ...(name.trim() ? { name: name.trim() } : {}),
      });
      close();
    } catch (err) {
      // 409 = already on the list; anything else is shown on the field too.
      setError(
        getApiErrorStatus(err) === 409
          ? getApiErrorMessage(err, "This address is already subscribed.")
          : getApiErrorMessage(err, "Could not add the subscriber."),
      );
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      size="medium"
      title="Add Subscriber"
      description="Adds the address to the mailing list and sends the welcome email."
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="subscriber-form" loading={saving}>
            Add Subscriber
          </Button>
        </div>
      }
    >
      <form
        id="subscriber-form"
        onSubmit={submit}
        className="space-y-4"
        noValidate
      >
        <Field>
          <FieldLabel htmlFor="subscriber-email">Email address</FieldLabel>
          <Input
            id="subscriber-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            placeholder="name@example.com"
            aria-invalid={error ? true : undefined}
          />
          {error && <FieldError>{error}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor="subscriber-name">Name (optional)</FieldLabel>
          <Input
            id="subscriber-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Their name"
            maxLength={80}
          />
        </Field>
      </form>
    </Dialog>
  );
}
