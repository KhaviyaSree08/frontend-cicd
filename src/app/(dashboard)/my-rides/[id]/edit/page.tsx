"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageTitle } from "@/components/AppShell";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { gql } from "@/lib/graphql-client";
import type { Ride } from "@/types/app";

const RIDE = `query Ride($id: ID!) {
  ride(id: $id) { id source destination rideDate rideTime availableSeats pricePerSeat vehicleType description status approvedCount driver { id name email phone role isBlocked driverRating reviewCount } }
}`;
const UPDATE = `mutation UpdateRide($input: UpdateRideInput!) { updateRide(input: $input) { id } }`;

function dateValue(value?: string) {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

export default function EditRidePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [ride, setRide] = useState<Ride | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    gql<{ ride: Ride }>(RIDE, { id }).then((data) => setRide(data.ride)).catch((err) => setError(err.message));
  }, [id]);

  async function submit(formData: FormData) {
    setLoading(true);
    setError("");
    try {
      await gql(UPDATE, {
        input: {
          id,
          source: formData.get("source"),
          destination: formData.get("destination"),
          rideDate: formData.get("rideDate"),
          rideTime: formData.get("rideTime"),
          availableSeats: Number(formData.get("availableSeats")),
          pricePerSeat: Number(formData.get("pricePerSeat")),
          vehicleType: formData.get("vehicleType"),
          description: formData.get("description")
        }
      });
      router.push("/my-rides");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update ride");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageTitle title="Edit Ride" />
      {!ride ? (
        <p className="text-sm text-slate-500">Loading ride...</p>
      ) : (
        <Card>
          <form action={submit} className="grid gap-4 md:grid-cols-2">
            <Field label="Source"><input className={inputClass} name="source" defaultValue={ride.source} required /></Field>
            <Field label="Destination"><input className={inputClass} name="destination" defaultValue={ride.destination} required /></Field>
            <Field label="Date"><input className={inputClass} name="rideDate" type="date" defaultValue={dateValue(ride.rideDate)} required /></Field>
            <Field label="Time"><input className={inputClass} name="rideTime" type="time" defaultValue={ride.rideTime} required /></Field>
            <Field label="Seats"><input className={inputClass} name="availableSeats" type="number" min={1} max={8} defaultValue={ride.availableSeats} required /></Field>
            <Field label="Price per seat"><input className={inputClass} name="pricePerSeat" type="number" min={0} defaultValue={ride.pricePerSeat} required /></Field>
            <Field label="Vehicle type"><input className={inputClass} name="vehicleType" defaultValue={ride.vehicleType} required /></Field>
            <Field label="Description"><textarea className={`${inputClass} min-h-24`} name="description" defaultValue={ride.description ?? ""} /></Field>
            {error ? <p className="rounded-md bg-red-50 p-3 text-sm text-coral md:col-span-2">{error}</p> : null}
            <div className="md:col-span-2"><Button disabled={loading}>{loading ? "Saving..." : "Save Changes"}</Button></div>
          </form>
        </Card>
      )}
    </>
  );
}
