export type Role = "STUDENT" | "ADMIN";
export type RideStatus = "ACTIVE" | "COMPLETED" | "CANCELLED" | "FULL";
export type BookingStatus = "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  isBlocked: boolean;
  driverRating: number;
  reviewCount: number;
};

export type Ride = {
  id: string;
  source: string;
  destination: string;
  rideDate: string;
  rideTime: string;
  availableSeats: number;
  pricePerSeat: number;
  vehicleType: string;
  description?: string | null;
  status: RideStatus;
  driver: User;
  approvedCount: number;
};

export type Booking = {
  id: string;
  status: BookingStatus;
  createdAt: string;
  ride: Ride;
  passenger: User;
};

export type Review = {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  ride: Ride;
  reviewer: User;
  driver: User;
};
