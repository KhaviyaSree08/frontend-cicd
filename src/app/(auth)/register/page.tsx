"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { gql } from "@/lib/graphql-client";
import { Button, Card, Field, inputClass } from "@/components/ui";

const REGISTER = `mutation Register($input: RegisterInput!) { register(input: $input) { token user { id name role } } }`;

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(formData: FormData) {
    setLoading(true);
    setError("");
    try {
      const input = Object.fromEntries(formData);
      const data = await gql<{ register: { token: string } }>(REGISTER, { input });
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: data.register.token })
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
      <p className="mt-2 text-sm text-slate-600">Use your campus details to start sharing rides.</p>
      <form action={submit} className="mt-6 grid gap-4">
        <Field label="Name">
          <input className={inputClass} name="name" required />
        </Field>
        <Field label="College email">
          <input className={inputClass} name="email" type="email" required />
        </Field>
        <Field label="Phone">
          <input className={inputClass} name="phone" required />
        </Field>
        <Field label="Password">
          <input className={inputClass} name="password" type="password" minLength={8} required />
        </Field>
        {error ? <p className="rounded-md bg-red-50 p-3 text-sm text-coral">{error}</p> : null}
        <Button disabled={loading}>{loading ? "Creating..." : "Register"}</Button>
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
