"use client";
import { useRouter } from "next/navigation";
import { Feedback } from "../feedback/feedback";
import { useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
} from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PasswordField } from "./password-field";

const schema = z
  .object({
    name: z.string().trim().min(1, "Enter your name.").max(100),
    phone: z
      .string()
      .trim()
      .regex(
        /^\+[1-9][0-9 ()-]+$/,
        "Include your country code, for example +971.",
      )
      .refine(
        (v) => /^\+[1-9]\d{7,14}$/.test(v.replace(/[ ()-]/g, "")),
        "Enter a valid international phone number.",
      ),
    password: z.string().min(12, "Use at least 12 characters.").max(128),
    confirmPassword: z.string(),
    residentType: z.enum(["TENANT", "OWNER", "HOUSEHOLD"]),
    building: z.string().trim().min(1, "Enter your building.").max(100),
    unit: z.string().trim().min(1, "Enter your unit.").max(40),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords must match.",
  });
type Fields = z.infer<typeof schema>;
const fields = [
  ["name", "Full name", "text", "name"],
  ["phone", "Phone number with country code", "tel", "tel"],
  ["password", "Password (12 or more characters)", "password", "new-password"],
  ["confirmPassword", "Confirm password", "password", "new-password"],
  ["building", "Building", "text", "off"],
  ["unit", "Unit", "text", "off"],
] as const;
function Form({ token, staff }: { token: string; staff: boolean }) {
  const router = useRouter();
  const [failure, setFailure] = useState("");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Fields>({
    defaultValues: staff
      ? {
          name: "Staff",
          residentType: "TENANT",
          building: "Staff",
          unit: "Staff",
        }
      : undefined,
  });
  const [key] = useState(() => crypto.randomUUID());
  const submit = useMutation({
    retry: false,
    onError: (error) =>
      setFailure(
        error instanceof TypeError
          ? "Connection unavailable. Please try again."
          : error.message,
      ),
    mutationFn: async (values: Fields) => {
      const response = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": key },
        body: JSON.stringify({ ...values, token }),
      });
      if (!response.ok) {
        throw new Error(
          response.status === 410
            ? "This invitation is unavailable. Ask for a new invitation."
            : response.status === 409
              ? "Registration could not be completed with these details. Contact your community administrator."
              : "Registration could not be completed. Please try again.",
        );
      }
      if (staff) {
        router.replace("/login");
        return;
      }
      const member = await fetch("/api/v1/auth/me", {
        cache: "no-store",
      }).catch(() => null);
      router.replace(
        member?.ok && (await member.json()).status === "APPROVED"
          ? "/marketplace"
          : "/pending",
      );
    },
  });
  return (
    <form
      method="post"
      onSubmit={handleSubmit((values) => {
        const result = schema.safeParse(values);
        if (!result.success) {
          result.error.issues.forEach((issue, index) =>
            setError(
              issue.path[0] as keyof Fields,
              { message: issue.message },
              { shouldFocus: index === 0 },
            ),
          );
          return;
        }
        submit.mutate(result.data);
      })}
    >
      {(staff ? fields.slice(1, 4) : fields).map(
        ([name, label, type, auto]) => (
          <div key={name}>
            {type === "password" ? (
              <PasswordField
                label={label}
                visibilityName={
                  name === "confirmPassword"
                    ? "password confirmation"
                    : "password"
                }
                registration={register(name)}
                autoComplete="new-password"
                invalid={!!errors[name]}
                describedBy={errors[name] ? name + "-error" : undefined}
              />
            ) : (
              <label>
                {label}
                <input
                  type={type}
                  autoComplete={auto}
                  required
                  aria-invalid={!!errors[name]}
                  aria-describedby={errors[name] ? name + "-error" : undefined}
                  {...register(name)}
                />
              </label>
            )}
            <Feedback id={name + "-error"}>{errors[name]?.message}</Feedback>
          </div>
        ),
      )}
      {!staff && (
        <label>
          Resident type
          <select required defaultValue="" {...register("residentType")}>
            <option value="" disabled>
              Select resident type
            </option>
            <option value="TENANT">Tenant</option>
            <option value="OWNER">Owner</option>
            <option value="HOUSEHOLD">Household member</option>
          </select>
        </label>
      )}
      <Feedback reserve>{failure}</Feedback>
      <button disabled={submit.isPending || submit.isSuccess}>
        {submit.isPending
          ? "Registering…"
          : staff
            ? "Activate account"
            : "Request membership"}
      </button>
    </form>
  );
}
export default function RegistrationForm({
  token,
  staff = false,
}: {
  token: string;
  staff?: boolean;
}) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Form token={token} staff={staff} />
    </QueryClientProvider>
  );
}
