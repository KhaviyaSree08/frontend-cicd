export const typeDefs = `#graphql
  enum Role { STUDENT ADMIN }
  enum RideStatus { ACTIVE COMPLETED CANCELLED FULL }
  enum BookingStatus { PENDING APPROVED REJECTED COMPLETED }

  scalar DateTime

  type User {
    id: ID!
    name: String!
    email: String!
    phone: String!
    role: Role!
    isBlocked: Boolean!
    createdAt: DateTime!
    driverRating: Float!
    reviewCount: Int!
  }

  type Ride {
    id: ID!
    driverId: ID!
    source: String!
    destination: String!
    rideDate: DateTime!
    rideTime: String!
    availableSeats: Int!
    pricePerSeat: Float!
    vehicleType: String!
    description: String
    status: RideStatus!
    createdAt: DateTime!
    driver: User!
    bookings: [Booking!]!
    approvedCount: Int!
  }

  type Booking {
    id: ID!
    rideId: ID!
    passengerId: ID!
    status: BookingStatus!
    createdAt: DateTime!
    ride: Ride!
    passenger: User!
  }

  type Review {
    id: ID!
    rideId: ID!
    reviewerId: ID!
    driverId: ID!
    rating: Int!
    comment: String!
    createdAt: DateTime!
    ride: Ride!
    reviewer: User!
    driver: User!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type Analytics {
    totalUsers: Int!
    totalRides: Int!
    activeRides: Int!
    completedRides: Int!
    totalBookings: Int!
  }

  input RegisterInput {
    name: String!
    email: String!
    password: String!
    phone: String!
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input RideInput {
    source: String!
    destination: String!
    rideDate: String!
    rideTime: String!
    availableSeats: Int!
    pricePerSeat: Float!
    vehicleType: String!
    description: String
  }

  input UpdateRideInput {
    id: ID!
    source: String
    destination: String
    rideDate: String
    rideTime: String
    availableSeats: Int
    pricePerSeat: Float
    vehicleType: String
    description: String
  }

  type Query {
    me: User
    users: [User!]!
    user(id: ID!): User
    rides(source: String, destination: String, date: String, status: RideStatus, page: Int, limit: Int): [Ride!]!
    ride(id: ID!): Ride
    myCreatedRides: [Ride!]!
    myJoinedRides: [Ride!]!
    myBookings: [Booking!]!
    rideBookings(rideId: ID!): [Booking!]!
    reviews(driverId: ID!): [Review!]!
    analytics: Analytics!
  }

  type Mutation {
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!
    createRide(input: RideInput!): Ride!
    updateRide(input: UpdateRideInput!): Ride!
    deleteRide(id: ID!): Ride!
    completeRide(id: ID!): Ride!
    requestRide(rideId: ID!): Booking!
    approveBooking(id: ID!): Booking!
    rejectBooking(id: ID!): Booking!
    createReview(rideId: ID!, rating: Int!, comment: String!): Review!
    blockUser(id: ID!, blocked: Boolean!): User!
  }
`;
