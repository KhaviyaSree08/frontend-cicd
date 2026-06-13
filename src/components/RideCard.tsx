"use client";

import { Calendar, Car, IndianRupee, MapPin, Star, Users } from "lucide-react";
import type { Ride } from "@/types/app";
import { formatDate, money } from "@/lib/format";
import { Button, Card, StatusPill } from "@/components/ui";

export function RideCard({
  ride,
  onJoin,
  joining
}: {
  ride: Ride;
  onJoin?: (id: string) => void;
  joining?: boolean;
}) {
  return (
    <Card className="grid gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-ink">
            {ride.source} to {ride.destination}
          </h3>
          <p className="text-sm text-slate-500">Driven by {ride.driver.name}</p>
        </div>
        <StatusPill status={ride.status} />
      </div>
      <div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
        <span className="flex items-center gap-2">
          <Calendar size={16} /> {formatDate(ride.rideDate)} at {ride.rideTime}
        </span>
        <span className="flex items-center gap-2">
          <Users size={16} /> {ride.availableSeats} seats left
        </span>
        <span className="flex items-center gap-2">
          <IndianRupee size={16} /> {money(ride.pricePerSeat)} per seat
        </span>
        <span className="flex items-center gap-2">
          <Car size={16} /> {ride.vehicleType}
        </span>
        <span className="flex items-center gap-2">
          <Star size={16} /> {ride.driver.driverRating || "New"} rating
        </span>
        <span className="flex items-center gap-2">
          <MapPin size={16} /> {ride.approvedCount} joined
        </span>
      </div>
      {ride.description ? <p className="text-sm text-slate-600">{ride.description}</p> : null}
      {onJoin ? (
        <Button onClick={() => onJoin(ride.id)} disabled={joining || ride.status !== "ACTIVE"}>
          {joining ? "Requesting..." : "Join Ride"}
        </Button>
      ) : null}
    </Card>
  );
}
