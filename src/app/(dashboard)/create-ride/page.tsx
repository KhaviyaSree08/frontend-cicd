"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageTitle } from "@/components/AppShell";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { gql } from "@/lib/graphql-client";

const CREATE = `mutation CreateRide($input: RideInput!) { createRide(input: $input) { id } }`;

export default function CreateRidePage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(formData: FormData) {
    setLoading(true);
    setError("");
    try {
      const input = {
        source: formData.get("source"),
        destination: formData.get("destination"),
        rideDate: formData.get("rideDate"),
        rideTime: formData.get("rideTime"),
        availableSeats: Number(formData.get("availableSeats")),
        pricePerSeat: Number(formData.get("pricePerSeat")),
        vehicleType: formData.get("vehicleType"),
        description: formData.get("description")
      };
      await gql(CREATE, { input });
      router.push("/my-rides");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create ride");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageTitle title="Create Ride" />
      <Card>
        <form action={submit} className="grid gap-4 md:grid-cols-2">
          <Field label="Source">
            <input className={inputClass} name="source" required />
          </Field>
          <Field label="Destination">
            <input className={inputClass} name="destination" required />
          </Field>
          <Field label="Date">
            <input className={inputClass} name="rideDate" type="date" required />
          </Field>
          <Field label="Time">
            <input className={inputClass} name="rideTime" type="time" required />
          </Field>
          <Field label="Seats">
            <input className={inputClass} name="availableSeats" type="number" min={1} max={8} required />
          </Field>
          <Field label="Price per seat">
            <input className={inputClass} name="pricePerSeat" type="number" min={0} required />
          </Field>
          <Field label="Vehicle type">
            <input className={inputClass} name="vehicleType" placeholder="Car, bike, auto" required />
          </Field>
          <Field label="Description">
            <textarea className={`${inputClass} min-h-24`} name="description" />
          </Field>
          {error ? <p className="rounded-md bg-red-50 p-3 text-sm text-coral md:col-span-2">{error}</p> : null}
          <div className="md:col-span-2">
            <Button disabled={loading}>{loading ? "Creating..." : "Create Ride"}</Button>
          </div>
        </form>
      </Card>
    </>
  );
}
