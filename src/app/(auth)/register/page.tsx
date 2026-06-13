"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { gql } from "@/lib/graphql-client";
import { Button, Card, Field, inputClass } from "@/components/ui";

const REGISTER = `
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      token
      user {
        id
        name
        role
      }
    }
  }
`;

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(formData: FormData) {
    setLoading(true);
    setError("");

    try {
      const input = Object.fromEntries(formData);

      const phone = String(input.phone);
      const email = String(input.email);

      if (!/^\d{10}$/.test(phone)) {
        setError("Phone number must be exactly 10 digits");
        return;
      }

      if (!email.endsWith("@sece.ac.in")) {
        setError("Only SECE email addresses are allowed");
        return;
      }

      const data = await gql<{ register: { token: string } }>(REGISTER, {
        input,
      });

      await fetch("/api/auth/session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token: data.register.token }),
      });

      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to register");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <h1 className="text-3xl font-black text-ink">Create account</h1>

      <p className="mt-2 text-sm text-slate-600">
        Use your campus details to start sharing rides.
      </p>

      <form action={submit} className="mt-6 grid gap-4">
        <Field label="Name">
          <input className={inputClass} name="name" required />
        </Field>

        <Field label="College email">
          <input
            className={inputClass}
            name="email"
            type="email"
            pattern="^[a-zA-Z0-9._%+-]+@sece\.ac\.in$"
            title="Email must end with @sece.ac.in"
            placeholder="yourname@sece.ac.in"
            required
          />
        </Field>

        <Field label="Phone">
          <input
            className={inputClass}
            name="phone"
            type="tel"
            inputMode="numeric"
            pattern="[0-9]{10}"
            minLength={10}
            maxLength={10}
            title="Phone number must be exactly 10 digits"
            placeholder="9876543210"
            required
          />
        </Field>

        <Field label="Password">
          <input
            className={inputClass}
            name="password"
            type="password"
            minLength={8}
            required
          />
        </Field>

        {error ? (
          <p className="rounded-md bg-red-50 p-3 text-sm text-coral">
            {error}
          </p>
        ) : null}

        <Button disabled={loading}>
          {loading ? "Creating..." : "Register"}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        Already registered?{" "}
        <Link className="font-semibold text-campus" href="/login">
          Login
        </Link>
      </p>
    </Card>
  );
}