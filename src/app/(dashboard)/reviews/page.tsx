"use client";

import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { PageTitle } from "@/components/AppShell";
import { Button, Card, EmptyState, Field, inputClass, StatusPill } from "@/components/ui";
import { gql } from "@/lib/graphql-client";
import { formatDate } from "@/lib/format";
import type { Booking, Review, User } from "@/types/app";

const DATA = `query ReviewsData {
  me { id name email phone role isBlocked driverRating reviewCount }
  myBookings { id status createdAt ride { id source destination rideDate rideTime availableSeats pricePerSeat vehicleType description status approvedCount driver { id name email phone role isBlocked driverRating reviewCount } } passenger { id name email phone role isBlocked driverRating reviewCount } }
}`;
const REVIEWS = `query Reviews($driverId: ID!) {
  reviews(driverId: $driverId) { id rating comment createdAt reviewer { id name email phone role isBlocked driverRating reviewCount } ride { id source destination rideDate rideTime availableSeats pricePerSeat vehicleType description status approvedCount driver { id name email phone role isBlocked driverRating reviewCount } } driver { id name email phone role isBlocked driverRating reviewCount } }
}`;
const CREATE = `mutation CreateReview($rideId: ID!, $rating: Int!, $comment: String!) { createReview(rideId: $rideId, rating: $rating, comment: $comment) { id } }`;

export default function ReviewsPage() {
  const [me, setMe] = useState<User | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [driverId, setDriverId] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const data = await gql<{ me: User; myBookings: Booking[] }>(DATA);
    setMe(data.me);
    setBookings(data.myBookings);
    const selectedDriver = driverId || data.myBookings.find((booking) => booking.status === "COMPLETED")?.ride.driver.id || data.me.id;
    setDriverId(selectedDriver);
    const reviewData = await gql<{ reviews: Review[] }>(REVIEWS, { driverId: selectedDriver });
    setReviews(reviewData.reviews);
  }

  useEffect(() => {
    load().catch((err) => setMessage(err.message));
  }, []);

  async function submit(formData: FormData) {
    setMessage("");
    try {
      await gql(CREATE, {
        rideId: formData.get("rideId"),
        rating: Number(formData.get("rating")),
        comment: formData.get("comment")
      });
      setMessage("Review posted.");
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to create review");
    }
  }

  const completed = bookings.filter((booking) => booking.status === "COMPLETED");
  const rating = reviews.length ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1) : "New";

  return (
    <>
      <PageTitle title="Reviews" />
      {message ? <p className="mb-4 rounded-md bg-teal-50 p-3 text-sm text-campus">{message}</p> : null}
      <div className="grid gap-6 xl:grid-cols-[24rem_1fr]">
        <Card>
          <h2 className="text-lg font-bold text-ink">Driver rating</h2>
          <p className="mt-3 flex items-center gap-2 text-4xl font-black text-ink"><Star className="text-amberline" /> {rating}</p>
          <p className="mt-1 text-sm text-slate-500">{reviews.length} reviews shown</p>
          <div className="mt-6">
            <Field label="View driver">
              <select className={inputClass} value={driverId} onChange={async (event) => {
                setDriverId(event.target.value);
                const data = await gql<{ reviews: Review[] }>(REVIEWS, { driverId: event.target.value });
                setReviews(data.reviews);
              }}>
                {me ? <option value={me.id}>My driver profile</option> : null}
                {completed.map((booking) => <option key={booking.id} value={booking.ride.driver.id}>{booking.ride.driver.name}</option>)}
              </select>
            </Field>
          </div>
          {completed.length ? (
            <form action={submit} className="mt-6 grid gap-4">
              <Field label="Completed ride">
                <select className={inputClass} name="rideId">
                  {completed.map((booking) => (
                    <option key={booking.id} value={booking.ride.id}>{booking.ride.source} to {booking.ride.destination}</option>
                  ))}
                </select>
              </Field>
              <Field label="Rating">
                <select className={inputClass} name="rating">
                  {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </Field>
              <Field label="Comment">
                <textarea className={`${inputClass} min-h-24`} name="comment" required />
              </Field>
              <Button>Submit Review</Button>
            </form>
          ) : null}
        </Card>
        <section className="grid gap-4">
          {reviews.length ? reviews.map((review) => (
            <Card key={review.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink">{review.reviewer.name}</p>
                  <p className="text-sm text-slate-500">{review.ride.source} to {review.ride.destination} on {formatDate(review.ride.rideDate)}</p>
                </div>
                <StatusPill status={`${review.rating}/5`} />
              </div>
              <p className="mt-3 text-sm text-slate-700">{review.comment}</p>
            </Card>
          )) : <EmptyState title="No reviews yet" text="Completed passengers can review drivers after the ride is marked complete." />}
        </section>
      </div>
    </>
  );
}
