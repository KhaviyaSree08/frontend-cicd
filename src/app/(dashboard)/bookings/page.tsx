"use client";

import { Check, X } from "lucide-react";
import { useEffect, useState } from "react";
import { PageTitle } from "@/components/AppShell";
import { Button, EmptyState, StatusPill } from "@/components/ui";
import { gql } from "@/lib/graphql-client";
import { formatDate } from "@/lib/format";
import type { Booking, Ride } from "@/types/app";

const DATA = `query BookingData {
  myCreatedRides { id source destination rideDate rideTime availableSeats pricePerSeat vehicleType description status approvedCount driver { id name email phone role isBlocked driverRating reviewCount } }
}`;
const RIDE_BOOKINGS = `query RideBookings($rideId: ID!) {
  rideBookings(rideId: $rideId) { id status createdAt passenger { id name email phone role isBlocked driverRating reviewCount } ride { id source destination rideDate rideTime availableSeats pricePerSeat vehicleType description status approvedCount driver { id name email phone role isBlocked driverRating reviewCount } } }
}`;
const APPROVE = `mutation Approve($id: ID!) { approveBooking(id: $id) { id status } }`;
const REJECT = `mutation Reject($id: ID!) { rejectBooking(id: $id) { id status } }`;

export default function BookingsPage() {
  const [rides, setRides] = useState<Ride[]>([]);
  const [selected, setSelected] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [message, setMessage] = useState("");

  async function loadRides() {
    const data = await gql<{ myCreatedRides: Ride[] }>(DATA);
    setRides(data.myCreatedRides);
    const rideId = selected || data.myCreatedRides[0]?.id || "";
    setSelected(rideId);
    if (rideId) await loadBookings(rideId);
  }

  async function loadBookings(rideId: string) {
    const data = await gql<{ rideBookings: Booking[] }>(RIDE_BOOKINGS, { rideId });
    setBookings(data.rideBookings);
  }

  useEffect(() => {
    loadRides().catch((err) => setMessage(err.message));
  }, []);

  async function decide(query: string, id: string, text: string) {
    setMessage("");
    try {
      await gql(query, { id });
      setMessage(text);
      if (selected) await loadBookings(selected);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to update booking");
    }
  }

  return (
    <>
      <PageTitle title="Booking Requests" />
      {message ? <p className="mb-4 rounded-md bg-teal-50 p-3 text-sm text-campus">{message}</p> : null}
      {rides.length ? (
        <>
          <select
            className="focus-ring mb-5 min-h-11 rounded-md border border-slate-200 bg-white px-3 text-sm"
            value={selected}
            onChange={(event) => {
              setSelected(event.target.value);
              loadBookings(event.target.value);
            }}
          >
            {rides.map((ride) => (
              <option key={ride.id} value={ride.id}>
                {ride.source} to {ride.destination} - {formatDate(ride.rideDate)}
              </option>
            ))}
          </select>
          {bookings.length ? (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-soft">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-4">Passenger</th>
                    <th className="p-4">Contact</th>
                    <th className="p-4">Requested</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((booking) => (
                    <tr key={booking.id} className="border-t border-slate-100">
                      <td className="p-4 font-semibold text-ink">{booking.passenger.name}</td>
                      <td className="p-4 text-slate-600">{booking.passenger.email}<br />{booking.passenger.phone}</td>
                      <td className="p-4 text-slate-600">{formatDate(booking.createdAt)}</td>
                      <td className="p-4"><StatusPill status={booking.status} /></td>
                      <td className="flex gap-2 p-4">
                        <Button variant="secondary" disabled={booking.status !== "PENDING"} onClick={() => decide(APPROVE, booking.id, "Booking approved.")}>
                          <Check size={16} /> Accept
                        </Button>
                        <Button variant="danger" disabled={booking.status !== "PENDING"} onClick={() => decide(REJECT, booking.id, "Booking rejected.")}>
                          <X size={16} /> Reject
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No requests yet" text="Pending passenger requests for the selected ride will appear here." />
          )}
        </>
      ) : (
        <EmptyState title="No rides to manage" text="Create a ride first, then review passenger requests here." />
      )}
    </>
  );
}
