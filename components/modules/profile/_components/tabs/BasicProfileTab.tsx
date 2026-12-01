"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { Camera, Lock, Mail, Phone, ShieldCheck, User } from "lucide-react";
import { Field, FieldError, FieldLabel, Input } from "@/components/ui";
import { Button } from "@/components/ui/button/Button";
import { useUpdateMyProfileMutation } from "@/featured/profile/profileApiSlice";
import { getApiErrorMessage } from "@/lib/apiError";
import { buildMediaFormData } from "@/lib/formData";

import type { MyProfile } from "../../_types/profile.types";
import { Section } from "../shared/Section";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function formatDate(iso?: string | null, withTime = false): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" } : {}),
  }).format(date);
}

/**
 * Name, phone and photo. Email is the sign-in identity, so it is shown but
 * cannot be changed here — the API rejects it on this endpoint too.
 */
export default function BasicProfileTab({ profile }: { profile: MyProfile }) {
  const [name, setName] = useState(profile.name ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const [updateProfile, { isLoading }] = useUpdateMyProfileMutation();

  const dirty =
    name.trim() !== (profile.name ?? "") ||
    phone.trim() !== (profile.phone ?? "") ||
    !!image;

  const pickImage = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("The image must be under 5 MB.");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const reset = () => {
    setName(profile.name ?? "");
    setPhone(profile.phone ?? "");
    setImage(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setErrors({});
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (name.trim().length < 2)
      next.name = "Name must be at least 2 characters";
    if (phone.trim() && !/^[+()\-.\s\d]{6,25}$/.test(phone.trim())) {
      next.phone = "Enter a valid phone number";
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    try {
      await updateProfile(
        buildMediaFormData(
          { name: name.trim(), phone: phone.trim() },
          { profileImage: image },
        ),
      ).unwrap();
      setImage(null);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not update your profile."));
    }
  };

  const avatar = preview ?? profile.profileImage?.url ?? null;

  return (
    <form onSubmit={save} className="space-y-6" noValidate>
      {/* Identity */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-linear-to-r from-primary/5 to-transparent p-4 sm:flex-row sm:items-center">
        <div className="relative w-fit">
          {avatar ? (
            <Image
              src={avatar}
              alt={profile.name}
              width={72}
              height={72}
              className="size-18 rounded-2xl object-cover ring-2 ring-primary/20"
              unoptimized
            />
          ) : (
            <div className="flex size-18 items-center justify-center rounded-2xl bg-primary/10 ring-2 ring-primary/20">
              <User className="size-8 text-primary" />
            </div>
          )}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="absolute -bottom-1.5 -right-1.5 flex size-7 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm hover:text-primary"
            aria-label="Change photo"
          >
            <Camera className="size-3.5" />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              pickImage(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-base font-semibold text-foreground">
            {profile.name}
            {profile.twoFactor?.enabled && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">
                <ShieldCheck className="size-3" /> 2FA on
              </span>
            )}
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {profile.email}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {profile.roleId?.name ?? "—"} · Member since{" "}
            {formatDate(profile.createdAt)} · Last sign-in{" "}
            {formatDate(profile.lastLoginAt, true)}
          </p>
        </div>
      </div>

      <Section
        title="Personal information"
        desc="How you appear to the rest of the admin team."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="profile-name">Full name</FieldLabel>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((p) => ({ ...p, name: undefined }));
              }}
              startIcon={<User className="size-4" />}
              maxLength={80}
              aria-invalid={errors.name ? true : undefined}
              className="h-10"
            />
            {errors.name && <FieldError>{errors.name}</FieldError>}
          </Field>

          <Field>
            <FieldLabel htmlFor="profile-phone">Phone</FieldLabel>
            <Input
              id="profile-phone"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setErrors((p) => ({ ...p, phone: undefined }));
              }}
              startIcon={<Phone className="size-4" />}
              placeholder="(123) 456-7890"
              maxLength={25}
              aria-invalid={errors.phone ? true : undefined}
              className="h-10"
            />
            {errors.phone && <FieldError>{errors.phone}</FieldError>}
          </Field>

          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="profile-email">Email</FieldLabel>
            <Input
              id="profile-email"
              value={profile.email}
              readOnly
              disabled
              startIcon={<Mail className="size-4" />}
              endIcon={<Lock className="size-3.5" />}
              className="h-10 cursor-not-allowed"
            />
            <p className="text-xs text-muted-foreground">
              Your email is your sign-in and cannot be changed here. Ask a Super
              Admin if it needs updating.
            </p>
          </Field>
        </div>
      </Section>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={reset}
          disabled={!dirty || isLoading}
        >
          Discard
        </Button>
        <Button
          type="submit"
          loading={isLoading}
          disabled={!dirty || isLoading}
        >
          Save changes
        </Button>
      </div>
    </form>
  );
}
