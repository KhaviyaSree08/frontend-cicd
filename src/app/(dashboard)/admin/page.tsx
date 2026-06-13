"use client";

import { ShieldBan, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PageTitle } from "@/components/AppShell";
import { Button, Card, EmptyState, Stat, StatusPill } from "@/components/ui";
import { gql } from "@/lib/graphql-client";
import { formatDate, money } from "@/lib/format";
import type { Ride, User } from "@/types/app";

type Analytics = {
  totalUsers: number;
  totalRides: number;
  activeRides: number;
  completedRides: number;
  totalBookings: number;
};

const ADMIN = `query Admin {
  analytics { totalUsers totalRides activeRides completedRides totalBookings }
  users { id name email phone role isBlocked driverRating reviewCount }
  rides(limit: 50) { id source destination rideDate rideTime availableSeats pricePerSeat vehicleType description status approvedCount driver { id name email phone role isBlocked driverRating reviewCount } }
}`;
const BLOCK = `mutation Block($id: ID!, $blocked: Boolean!) { blockUser(id: $id, blocked: $blocked) { id isBlocked } }`;
const DELETE = `mutation DeleteRide($id: ID!) { deleteRide(id: $id) { id status } }`;

export default function AdminPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [rides, setRides] = useState<Ride[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const data = await gql<{ analytics: Analytics; users: User[]; rides: Ride[] }>(ADMIN);
    setAnalytics(data.analytics);
    setUsers(data.users);
    setRides(data.rides);
  }

  useEffect(() => {
    load().catch((err) => setMessage(err.message));
  }, []);

  async function block(user: User) {
    setMessage("");
    await gql(BLOCK, { id: user.id, blocked: !user.isBlocked });
    setMessage(user.isBlocked ? "User unblocked." : "User blocked.");
    await load();
  }

  async function removeRide(id: string) {
    setMessage("");
    await gql(DELETE, { id });
    setMessage("Ride removed.");
    await load();
  }

  const completionRate = useMemo(() => {
    if (!analytics?.totalRides) return 0;
    return Math.round((analytics.completedRides / analytics.totalRides) * 100);
  }, [analytics]);

  return (
    <>
      <PageTitle title="Admin Dashboard" />
      {message ? <p className="mb-4 rounded-md bg-teal-50 p-3 text-sm text-campus">{message}</p> : null}
      {analytics ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Stat label="Total Users" value={analytics.totalUsers} />
          <Stat label="Total Rides" value={analytics.totalRides} />
          <Stat label="Active Rides" value={analytics.activeRides} />
          <Stat label="Completed Rides" value={analytics.completedRides} />
          <Stat label="Bookings" value={analytics.totalBookings} />
        </div>
      ) : <p className="text-sm text-slate-500">Loading admin metrics...</p>}
      <Card className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">Completion analytics</h2>
          <span className="text-sm font-semibold text-campus">{completionRate}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full bg-campus" style={{ width: `${completionRate}%` }} />
        </div>
      </Card>
      <section className="mt-8">
        <h2 className="mb-4 text-xl font-bold text-ink">Users</h2>
        {users.length ? (
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-soft">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-4">Name</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Rating</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-t border-slate-100">
                    <td className="p-4 font-semibold text-ink">{user.name}</td>
                    <td className="p-4 text-slate-600">{user.email}</td>
                    <td className="p-4 text-slate-600">{user.phone}</td>
                    <td className="p-4 text-slate-600">{user.role}</td>
                    <td className="p-4 text-slate-600">{user.driverRating || "New"}</td>
                    <td className="p-4"><StatusPill status={user.isBlocked ? "BLOCKED" : "ACTIVE"} /></td>
                    <td className="p-4">
                      <Button variant={user.isBlocked ? "secondary" : "danger"} onClick={() => block(user)}>
                        <ShieldBan size={16} /> {user.isBlocked ? "Unblock" : "Block"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="No users" text="Registered students and admins will appear here." />}
      </section>
      <section className="mt-8">
        <h2 className="mb-4 text-xl font-bold text-ink">Rides</h2>
        {rides.length ? (
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-soft">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-4">Route</th>
                  <th className="p-4">Driver</th>
                  <th className="p-4">Schedule</th>
                  <th className="p-4">Seats</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {rides.map((ride) => (
                  <tr key={ride.id} className="border-t border-slate-100">
                    <td className="p-4 font-semibold text-ink">{ride.source} to {ride.destination}</td>
                    <td className="p-4 text-slate-600">{ride.driver.name}</td>
                    <td className="p-4 text-slate-600">{formatDate(ride.rideDate)} at {ride.rideTime}</td>
                    <td className="p-4 text-slate-600">{ride.availableSeats}</td>
                    <td className="p-4 text-slate-600">{money(ride.pricePerSeat)}</td>
                    <td className="p-4"><StatusPill status={ride.status} /></td>
                    <td className="p-4">
                      <Button variant="danger" disabled={ride.status === "CANCELLED"} onClick={() => removeRide(ride.id)}>
                        <Trash2 size={16} /> Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="No rides" text="Ride offers created by students will appear here." />}
      </section>
    </>
  );
}
