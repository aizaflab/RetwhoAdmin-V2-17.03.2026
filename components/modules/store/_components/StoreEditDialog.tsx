"use client";

import { useState } from "react";
import { Dialog, Field, FieldError, FieldLabel, Input } from "@/components/ui";
import { Button } from "@/components/ui/button/Button";
import SimpleSelect from "@/components/ui/select/SimpleSelect";
import { formatPhoneNumber, PHONE_PLACEHOLDER } from "@/lib/phone";

import { STORE_STATUS_OPTIONS, US_STATES } from "../_data/store-options";
import type {
  Store,
  StoreStatus,
  StoreUpdatePayload,
} from "../_types/store.types";

interface StoreEditDialogProps {
  store: Store | null;
  onClose: () => void;
  /** Rethrows on failure so the dialog stays open. */
  onSubmit: (id: string, data: StoreUpdatePayload) => Promise<unknown>;
  saving?: boolean;
}

type Form = Required<Omit<StoreUpdatePayload, "status">> & {
  status: StoreStatus;
};
type Errors = Partial<Record<keyof Form, string>>;

const ADDRESS_FIELDS = ["streetAddress", "city", "state", "zipCode"] as const;

const formOf = (store: Store): Form => ({
  companyName: store.companyName ?? "",
  dbaName: store.dbaName ?? "",
  email: store.email ?? "",
  phoneNumber: store.phoneNumber ?? "",
  fein: store.fein ?? "",
  resaleNumber: store.resaleNumber ?? "",
  tobaccoLicense: store.tobaccoLicense ?? "",
  foodLicense: store.foodLicense ?? "",
  streetAddress: store.streetAddress ?? "",
  city: store.city ?? "",
  state: store.state ?? "",
  zipCode: store.zipCode ?? "",
  status: store.status ?? "active",
});

const LICENSE = /^[A-Za-z0-9][A-Za-z0-9 ./-]{2,39}$/;

/** Edit a store's details — the same rules the API applies, checked first here. */
export default function StoreEditDialog({
  store,
  onClose,
  onSubmit,
  saving,
}: StoreEditDialogProps) {
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Errors>({});

  // Reload on every open so a previous edit never leaks into the next one.
  const [shown, setShown] = useState<Store | null>(null);
  if (store && store !== shown) {
    setShown(store);
    setForm(formOf(store));
    setErrors({});
  }
  if (!shown || !form) return null;

  const set = (key: keyof Form) => (value: string) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = (): Errors => {
    const next: Errors = {};
    if (form.companyName.trim().length < 2)
      next.companyName = "At least 2 characters";
    if (form.dbaName.trim().length < 2) next.dbaName = "At least 2 characters";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = "Enter a valid email";
    if (
      form.phoneNumber &&
      !/^\(\d{3}\)\s\d{3}-\d{4}$/.test(form.phoneNumber)
    ) {
      next.phoneNumber = `Format ${PHONE_PLACEHOLDER}`;
    } else if (!form.phoneNumber && shown.phoneNumber) {
      // The API has no way to clear a phone — only to replace it.
      next.phoneNumber = "Phone cannot be removed, only changed";
    }
    if (!form.fein.trim()) next.fein = "FEIN is required";
    for (const key of ["tobaccoLicense", "foodLicense"] as const) {
      const value = form[key].trim();
      if (value && !LICENSE.test(value))
        next[key] = "3–40 letters, digits, spaces, - . /";
    }
    if (form.streetAddress.trim().length < 3)
      next.streetAddress = "Enter the street address";
    if (!form.city.trim()) next.city = "City is required";
    if (!/^[A-Z]{2}$/.test(form.state)) next.state = "Pick a state";
    if (!/^\d{5}$/.test(form.zipCode.trim())) next.zipCode = "5 digits";
    return next;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) return;

    // Only what changed — and the four address parts together, as the API
    // requires, whenever any one of them did.
    const original = formOf(shown);
    const changes: StoreUpdatePayload = {};
    (Object.keys(form) as (keyof Form)[]).forEach((key) => {
      if (ADDRESS_FIELDS.includes(key as never)) return;
      const value =
        typeof form[key] === "string" ? form[key].trim() : form[key];
      if (value !== original[key]) {
        (changes as Record<string, unknown>)[key] = value;
      }
    });
    // An empty optional field is only sent to clear something that was set.
    for (const key of ["phoneNumber", "resaleNumber"] as const) {
      if (changes[key] === "" && !original[key]) delete changes[key];
    }
    if (ADDRESS_FIELDS.some((key) => form[key].trim() !== original[key])) {
      ADDRESS_FIELDS.forEach((key) => {
        changes[key] = form[key].trim();
      });
    }

    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }

    try {
      await onSubmit(shown._id, changes);
      onClose();
    } catch {
      // Toasted by the page.
    }
  };

  const text = (
    key: keyof Form,
    label: string,
    props: React.ComponentProps<typeof Input> = {},
  ) => (
    <Field>
      <FieldLabel htmlFor={`store-${key}`}>{label}</FieldLabel>
      <Input
        id={`store-${key}`}
        value={form[key]}
        onChange={(e) => set(key)(e.target.value)}
        aria-invalid={errors[key] ? true : undefined}
        className="h-10"
        {...props}
      />
      {errors[key] && <FieldError>{errors[key]}</FieldError>}
    </Field>
  );

  return (
    <Dialog
      open={!!store}
      onClose={onClose}
      size="xlarge"
      title="Edit Store"
      description={`${shown.companyName} · ${shown.businessType}`}
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="store-edit-form" loading={saving}>
            Save Changes
          </Button>
        </div>
      }
    >
      <form
        id="store-edit-form"
        onSubmit={submit}
        className="space-y-5"
        noValidate
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {text("companyName", "Company name", { maxLength: 100 })}
          {text("dbaName", "DBA name", { maxLength: 100 })}
          {text("email", "Email", { type: "email" })}
          <Field>
            <FieldLabel htmlFor="store-phoneNumber">Phone</FieldLabel>
            <Input
              id="store-phoneNumber"
              value={form.phoneNumber}
              onChange={(e) =>
                set("phoneNumber")(formatPhoneNumber(e.target.value))
              }
              placeholder={PHONE_PLACEHOLDER}
              aria-invalid={errors.phoneNumber ? true : undefined}
              className="h-10"
            />
            {errors.phoneNumber && (
              <FieldError>{errors.phoneNumber}</FieldError>
            )}
          </Field>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-foreground">Address</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              {text("streetAddress", "Street address", { maxLength: 120 })}
            </div>
            {text("city", "City", { maxLength: 80 })}
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel>State</FieldLabel>
                <SimpleSelect
                  options={US_STATES}
                  value={form.state}
                  onChange={set("state")}
                  className="h-10 rounded-md bg-card"
                />
                {errors.state && <FieldError>{errors.state}</FieldError>}
              </Field>
              {text("zipCode", "ZIP code", {
                maxLength: 5,
                inputMode: "numeric",
              })}
            </div>
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-foreground">
            Identification & licences
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {text("fein", "FEIN")}
            {text("resaleNumber", "Resale number")}
            {text("tobaccoLicense", "Tobacco licence")}
            {text("foodLicense", "Food licence")}
          </div>
        </div>

        <Field>
          <FieldLabel>Store status (the store&apos;s own)</FieldLabel>
          <SimpleSelect
            options={STORE_STATUS_OPTIONS}
            value={form.status}
            onChange={set("status")}
            className="h-10 rounded-md bg-card"
          />
          <p className="text-xs text-muted-foreground">
            To switch a store off for a policy reason, use{" "}
            <span className="font-medium">Suspend Store</span> instead — it
            records why and tells the owner.
          </p>
        </Field>
      </form>
    </Dialog>
  );
}
