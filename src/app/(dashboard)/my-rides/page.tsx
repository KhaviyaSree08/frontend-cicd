"use client";

import Link from "next/link";
import { CheckCircle2, Edit, Trash2, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { PageTitle } from "@/components/AppShell";
import { Button, EmptyState, LinkButton, StatusPill } from "@/components/ui";
import { gql } from "@/lib/graphql-client";
import { formatDate, money } from "@/lib/format";
import type { Ride } from "@/types/app";

const MY_RIDES = `query MyRides {
  myCreatedRides { id source destination rideDate rideTime availableSeats pricePerSeat vehicleType description status approvedCount driver { id name email phone role isBlocked driverRating reviewCount } }
}`;
const CANCEL = `mutation DeleteRide($id: ID!) { deleteRide(id: $id) { id status } }`;
const COMPLETE = `mutation CompleteRide($id: ID!) { completeRide(id: $id) { id status } }`;

export default function MyRidesPage() {
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function load() {
    const data = await gql<{ myCreatedRides: Ride[] }>(MY_RIDES);
    setRides(data.myCreatedRides);
    setLoading(false);
  }

  useEffect(() => {
    load().catch((err) => setMessage(err.message));
  }, []);

  async function mutate(query: string, id: string, text: string) {
    setMessage("");
    await gql(query, { id });
    setMessage(text);
    await load();
  }

  return (
    <>
      <PageTitle title="My Rides" action={<LinkButton href="/create-ride">Create Ride</LinkButton>} />
      {message ? <p className="mb-4 rounded-md bg-teal-50 p-3 text-sm text-campus">{message}</p> : null}
      {loading ? (
        <p className="text-sm text-slate-500">Loading your ride offers...</p>
      ) : rides.length ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-soft">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-4">Route</th>
                <th className="p-4">Schedule</th>
                <th className="p-4">Seats</th>
                <th className="p-4">Price</th>
                <th className="p-4">Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rides.map((ride) => (
                <tr key={ride.id} className="border-t border-slate-100">
                  <td className="p-4 font-semibold text-ink">{ride.source} to {ride.destination}</td>
                  <td className="p-4 text-slate-600">{formatDate(ride.rideDate)} at {ride.rideTime}</td>
                  <td className="p-4 text-slate-600">{ride.availableSeats}</td>
                  <td className="p-4 text-slate-600">{money(ride.pricePerSeat)}</td>
                  <td className="p-4"><StatusPill status={ride.status} /></td>
                  <td className="flex gap-2 p-4">
                    <Link className="focus-ring inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50" href={`/my-rides/${ride.id}/edit`}>
                      <Edit size={16} /> Edit
                    </Link>
                    <Link className="focus-ring inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50" href="/bookings">
                      <Users size={16} /> Requests
                    </Link>
                    <Button variant="secondary" onClick={() => mutate(COMPLETE, ride.id, "Ride marked completed.")} disabled={ride.status === "COMPLETED"}>
                      <CheckCircle2 size={16} /> Complete
                    </Button>
                    <Button variant="danger" onClick={() => mutate(CANCEL, ride.id, "Ride cancelled.")} disabled={ride.status === "CANCELLED"}>
                      <Trash2 size={16} /> Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No rides created" text="Offer your first ride and make a campus commute easier." action={<LinkButton href="/create-ride">Create Ride</LinkButton>} />
      )}
    </>
  );
}
