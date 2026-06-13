"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { PageTitle } from "@/components/AppShell";
import { RideCard } from "@/components/RideCard";
import { Button, Card, EmptyState, Field, inputClass } from "@/components/ui";
import { gql } from "@/lib/graphql-client";
import type { Ride } from "@/types/app";

const RIDES = `query Rides($source: String, $destination: String, $date: String) {
  rides(source: $source, destination: $destination, date: $date, status: ACTIVE) {
    id source destination rideDate rideTime availableSeats pricePerSeat vehicleType description status approvedCount
    driver { id name email phone role isBlocked driverRating reviewCount }
  }
}`;
const REQUEST = `mutation RequestRide($rideId: ID!) { requestRide(rideId: $rideId) { id status } }`;

export default function RidesPage() {
  const [rides, setRides] = useState<Ride[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState("");

  async function load(variables: Record<string, string> = {}) {
    setLoading(true);
    setMessage("");
    try {
      const data = await gql<{ rides: Ride[] }>(RIDES, variables);
      setRides(data.rides);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to load rides");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function search(formData: FormData) {
    await load({
      source: String(formData.get("source") ?? ""),
      destination: String(formData.get("destination") ?? ""),
      date: String(formData.get("date") ?? "")
    });
  }

  async function join(rideId: string) {
    setJoining(rideId);
    setMessage("");
    try {
      await gql(REQUEST, { rideId });
      setMessage("Ride request sent. The driver can approve it from Booking Requests.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to request ride");
    } finally {
      setJoining("");
    }
  }

  return (
    <>
      <PageTitle title="Search Rides" />
      <Card className="mb-6">
        <form action={search} className="grid gap-4 md:grid-cols-[1fr_1fr_12rem_auto] md:items-end">
          <Field label="Source">
            <input className={inputClass} name="source" placeholder="Campus gate" />
          </Field>
          <Field label="Destination">
            <input className={inputClass} name="destination" placeholder="Railway station" />
          </Field>
          <Field label="Date">
            <input className={inputClass} name="date" type="date" />
          </Field>
          <Button>
            <Search size={16} /> Search
          </Button>
        </form>
      </Card>
      {message ? <p className="mb-4 rounded-md bg-teal-50 p-3 text-sm text-campus">{message}</p> : null}
      {loading ? (
        <p className="text-sm text-slate-500">Loading matching rides...</p>
      ) : rides.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {rides.map((ride) => (
            <RideCard key={ride.id} ride={ride} onJoin={join} joining={joining === ride.id} />
          ))}
        </div>
      ) : (
        <EmptyState title="No rides found" text="Try a nearby source, a broader destination, or a different date." />
      )}
    </>
  );
}
