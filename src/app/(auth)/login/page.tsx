"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useState } from "react";
import { gql } from "@/lib/graphql-client";
import { Button, Card, Field, inputClass } from "@/components/ui";

const LOGIN = `mutation Login($input: LoginInput!) { login(input: $input) { token user { id name role } } }`;

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(formData: FormData) {
    setLoading(true);
    setError("");
    try {
      const input = Object.fromEntries(formData);
      const data = await gql<{ login: { token: string } }>(LOGIN, { input });
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: data.login.token })
      });
      router.push(params.get("next") ?? "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to login");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <h1 className="text-3xl font-black text-ink">Welcome back</h1>
      <p className="mt-2 text-sm text-slate-600">Sign in to find, offer, and manage campus rides.</p>
      <form action={submit} className="mt-6 grid gap-4">
        <Field label="Email">
          <input className={inputClass} name="email" type="email" required />
        </Field>
        <Field label="Password">
          <input className={inputClass} name="password" type="password" required />
        </Field>
        {error ? <p className="rounded-md bg-red-50 p-3 text-sm text-coral">{error}</p> : null}
        <Button disabled={loading}>{loading ? "Signing in..." : "Login"}</Button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">
        New here?{" "}
        <Link className="font-semibold text-campus" href="/register">
          Create an account
        </Link>
      </p>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Card><p className="text-sm text-slate-500">Loading login...</p></Card>}>
      <LoginForm />
    </Suspense>
  );
}
