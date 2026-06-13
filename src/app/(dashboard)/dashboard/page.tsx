"use client";

import { useEffect, useMemo, useState } from "react";
import { PageTitle } from "@/components/AppShell";
import { EmptyState, LinkButton, Stat } from "@/components/ui";
import { RideCard } from "@/components/RideCard";
import { gql } from "@/lib/graphql-client";
import type { Booking, Ride } from "@/types/app";

const DASHBOARD = `query Dashboard {
  rides(status: ACTIVE, limit: 6) { id source destination rideDate rideTime availableSeats pricePerSeat vehicleType description status approvedCount driver { id name driverRating reviewCount email phone role isBlocked } }
  myBookings { id status createdAt ride { id source destination rideDate rideTime availableSeats pricePerSeat vehicleType description status approvedCount driver { id name driverRating reviewCount email phone role isBlocked } } passenger { id name email phone role isBlocked driverRating reviewCount } }
  myCreatedRides { id source destination rideDate rideTime availableSeats pricePerSeat vehicleType description status approvedCount driver { id name driverRating reviewCount email phone role isBlocked } }
}`;

export default function DashboardPage() {
  const [data, setData] = useState<{ rides: Ride[]; myBookings: Booking[]; myCreatedRides: Ride[] } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    gql<{ rides: Ride[]; myBookings: Booking[]; myCreatedRides: Ride[] }>(DASHBOARD).then(setData).catch((err) => setError(err.message));
  }, []);

  const stats = useMemo(() => {
    const joined = data?.myBookings ?? [];
    return {
      upcoming: joined.filter((booking) => ["PENDING", "APPROVED"].includes(booking.status)).length,
      history: joined.filter((booking) => booking.status === "COMPLETED").length,
      created: data?.myCreatedRides.length ?? 0
    };
  }, [data]);

  return (
    <>
      <PageTitle title="Student Dashboard" action={<LinkButton href="/create-ride">Offer a Ride</LinkButton>} />
      {error ? <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-coral">{error}</p> : null}
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Upcoming joined rides" value={stats.upcoming} />
        <Stat label="Completed rides" value={stats.history} />
        <Stat label="Rides offered" value={stats.created} />
      </div>
      <section className="mt-8">
        <h2 className="mb-4 text-xl font-bold text-ink">Upcoming rides</h2>
        {!data ? (
          <p className="text-sm text-slate-500">Loading rides...</p>
        ) : data.rides.length ? (
          <div className="grid gap-4 xl:grid-cols-2">{data.rides.map((ride) => <RideCard key={ride.id} ride={ride} />)}</div>
        ) : (
          <EmptyState title="No upcoming rides" text="Create the first offer or check back later for new campus routes." />
        )}
      </section>
    </>
  );
}
