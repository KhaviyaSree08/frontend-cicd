import { GraphQLError, GraphQLScalarType, Kind } from "graphql";
import { BookingStatus, Prisma, RideStatus } from "@prisma/client";
import { hashPassword, signToken, verifyPassword } from "@/lib/auth";
import type { GraphQLContext } from "@/graphql/context/context";
import { normalizeSearch, requireAdmin, requireAuth } from "@/graphql/resolvers/helpers";
import {
  assertCollegeEmail,
  loginSchema,
  registerSchema,
  reviewInputSchema,
  rideInputSchema,
  updateRideInputSchema
} from "@/utils/validation";

const rideInclude = {
  driver: true,
  bookings: { include: { passenger: true, ride: { include: { driver: true } } }, orderBy: { createdAt: "desc" as const } },
  reviews: true
};

function toDate(date: string) {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) throw new Error("Invalid ride date");
  return parsed;
}

function dateRange(date?: string | null) {
  if (!date) return undefined;
  const start = toDate(date);
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 1);
  return { gte: start, lt: end };
}

export const resolvers = {
  DateTime: new GraphQLScalarType({
    name: "DateTime",
    serialize(value) {
      return value instanceof Date ? value.toISOString() : String(value);
    },
    parseValue(value) {
      return new Date(String(value));
    },
    parseLiteral(ast) {
      return ast.kind === Kind.STRING ? new Date(ast.value) : null;
    }
  }),
  Query: {
    me: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      if (!ctx.user) return null;
      return ctx.prisma.user.findUnique({ where: { id: ctx.user.id } });
    },
    users: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAdmin(ctx);
      return ctx.prisma.user.findMany({ orderBy: { createdAt: "desc" } });
    },
    user: async (_: unknown, { id }: { id: string }, ctx: GraphQLContext) => {
      requireAuth(ctx);
      return ctx.prisma.user.findUnique({ where: { id } });
    },
    rides: async (
      _: unknown,
      args: { source?: string; destination?: string; date?: string; status?: RideStatus; page?: number; limit?: number },
      ctx: GraphQLContext
    ) => {
      requireAuth(ctx);
      const page = Math.max(args.page ?? 1, 1);
      const limit = Math.min(Math.max(args.limit ?? 24, 1), 50);
      const where: Prisma.RideWhereInput = {
        status: args.status ?? undefined,
        source: normalizeSearch(args.source) ? { contains: normalizeSearch(args.source), mode: "insensitive" } : undefined,
        destination: normalizeSearch(args.destination)
          ? { contains: normalizeSearch(args.destination), mode: "insensitive" }
          : undefined,
        rideDate: dateRange(args.date)
      };
      return ctx.prisma.ride.findMany({
        where,
        include: rideInclude,
        orderBy: [{ rideDate: "asc" }, { rideTime: "asc" }],
        skip: (page - 1) * limit,
        take: limit
      });
    },
    ride: async (_: unknown, { id }: { id: string }, ctx: GraphQLContext) => {
      requireAuth(ctx);
      return ctx.prisma.ride.findUnique({ where: { id }, include: rideInclude });
    },
    myCreatedRides: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      return ctx.prisma.ride.findMany({ where: { driverId: user.id }, include: rideInclude, orderBy: { createdAt: "desc" } });
    },
    myJoinedRides: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const bookings = await ctx.prisma.booking.findMany({
        where: { passengerId: user.id },
        include: { ride: { include: rideInclude } },
        orderBy: { createdAt: "desc" }
      });
      return bookings.map((booking) => booking.ride);
    },
    myBookings: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      return ctx.prisma.booking.findMany({
        where: { passengerId: user.id },
        include: { passenger: true, ride: { include: rideInclude } },
        orderBy: { createdAt: "desc" }
      });
    },
    rideBookings: async (_: unknown, { rideId }: { rideId: string }, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const ride = await ctx.prisma.ride.findUnique({ where: { id: rideId } });
      if (!ride) throw new GraphQLError("Ride not found");
      if (ride.driverId !== user.id && user.role !== "ADMIN") throw new GraphQLError("Not allowed");
      return ctx.prisma.booking.findMany({
        where: { rideId },
        include: { passenger: true, ride: { include: rideInclude } },
        orderBy: { createdAt: "desc" }
      });
    },
    reviews: async (_: unknown, { driverId }: { driverId: string }, ctx: GraphQLContext) => {
      requireAuth(ctx);
      return ctx.prisma.review.findMany({
        where: { driverId },
        include: { reviewer: true, driver: true, ride: { include: rideInclude } },
        orderBy: { createdAt: "desc" }
      });
    },
    analytics: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAdmin(ctx);
      const [totalUsers, totalRides, activeRides, completedRides, totalBookings] = await Promise.all([
        ctx.prisma.user.count(),
        ctx.prisma.ride.count(),
        ctx.prisma.ride.count({ where: { status: "ACTIVE" } }),
        ctx.prisma.ride.count({ where: { status: "COMPLETED" } }),
        ctx.prisma.booking.count()
      ]);
      return { totalUsers, totalRides, activeRides, completedRides, totalBookings };
    }
  },
  Mutation: {
    register: async (_: unknown, { input }: { input: unknown }, ctx: GraphQLContext) => {
      const data = registerSchema.parse(input);
      assertCollegeEmail(data.email);
      const existing = await ctx.prisma.user.findUnique({ where: { email: data.email } });
      if (existing) throw new GraphQLError("Email is already registered");
      const user = await ctx.prisma.user.create({
        data: { ...data, password: await hashPassword(data.password) }
      });
      return { token: signToken(user), user };
    },
    login: async (_: unknown, { input }: { input: unknown }, ctx: GraphQLContext) => {
      const data = loginSchema.parse(input);
      const user = await ctx.prisma.user.findUnique({ where: { email: data.email } });
      if (!user || !(await verifyPassword(data.password, user.password))) throw new GraphQLError("Invalid email or password");
      if (user.isBlocked) throw new GraphQLError("Your account has been blocked");
      return { token: signToken(user), user };
    },
    createRide: async (_: unknown, { input }: { input: unknown }, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const data = rideInputSchema.parse(input);
      return ctx.prisma.ride.create({
        data: {
          ...data,
          driverId: user.id,
          rideDate: toDate(data.rideDate),
          pricePerSeat: new Prisma.Decimal(data.pricePerSeat)
        },
        include: rideInclude
      });
    },
    updateRide: async (_: unknown, { input }: { input: unknown }, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const data = updateRideInputSchema.parse(input);
      const ride = await ctx.prisma.ride.findUnique({ where: { id: data.id } });
      if (!ride) throw new GraphQLError("Ride not found");
      if (ride.driverId !== user.id && user.role !== "ADMIN") throw new GraphQLError("Not allowed");
      if (ride.status !== "ACTIVE" && user.role !== "ADMIN") throw new GraphQLError("Only active rides can be edited");
      return ctx.prisma.ride.update({
        where: { id: data.id },
        data: {
          source: data.source,
          destination: data.destination,
          rideDate: data.rideDate ? toDate(data.rideDate) : undefined,
          rideTime: data.rideTime,
          availableSeats: data.availableSeats,
          pricePerSeat: data.pricePerSeat === undefined ? undefined : new Prisma.Decimal(data.pricePerSeat),
          vehicleType: data.vehicleType,
          description: data.description
        },
        include: rideInclude
      });
    },
    deleteRide: async (_: unknown, { id }: { id: string }, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const ride = await ctx.prisma.ride.findUnique({ where: { id } });
      if (!ride) throw new GraphQLError("Ride not found");
      if (ride.driverId !== user.id && user.role !== "ADMIN") throw new GraphQLError("Not allowed");
      return ctx.prisma.ride.update({ where: { id }, data: { status: "CANCELLED" }, include: rideInclude });
    },
    completeRide: async (_: unknown, { id }: { id: string }, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const ride = await ctx.prisma.ride.findUnique({ where: { id } });
      if (!ride) throw new GraphQLError("Ride not found");
      if (ride.driverId !== user.id && user.role !== "ADMIN") throw new GraphQLError("Not allowed");
      return ctx.prisma.$transaction(async (tx) => {
        await tx.booking.updateMany({ where: { rideId: id, status: "APPROVED" }, data: { status: "COMPLETED" } });
        return tx.ride.update({ where: { id }, data: { status: "COMPLETED" }, include: rideInclude });
      });
    },
    requestRide: async (_: unknown, { rideId }: { rideId: string }, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const ride = await ctx.prisma.ride.findUnique({ where: { id: rideId } });
      if (!ride) throw new GraphQLError("Ride not found");
      if (ride.driverId === user.id) throw new GraphQLError("Drivers cannot join their own ride");
      if (ride.status !== "ACTIVE") throw new GraphQLError("Ride is not available");
      const existingBooking = await ctx.prisma.booking.findUnique({
        where: { rideId_passengerId: { rideId, passengerId: user.id } },
        include: { passenger: true, ride: { include: rideInclude } }
      });
      if (existingBooking) {
        throw new GraphQLError(
          existingBooking.status === "REJECTED"
            ? "Your previous request for this ride was rejected."
            : `You already have a ${existingBooking.status.toLowerCase()} request for this ride.`
        );
      }
      return ctx.prisma.booking.create({
        data: { rideId, passengerId: user.id },
        include: { passenger: true, ride: { include: rideInclude } }
      });
    },
    approveBooking: async (_: unknown, { id }: { id: string }, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const booking = await ctx.prisma.booking.findUnique({ where: { id }, include: { ride: true } });
      if (!booking) throw new GraphQLError("Booking not found");
      if (booking.ride.driverId !== user.id && user.role !== "ADMIN") throw new GraphQLError("Not allowed");
      if (booking.status !== BookingStatus.PENDING) throw new GraphQLError("Only pending bookings can be approved");
      if (booking.ride.availableSeats <= 0 || booking.ride.status !== "ACTIVE") throw new GraphQLError("No seats available");
      return ctx.prisma.$transaction(async (tx) => {
        const updatedRide = await tx.ride.update({
          where: { id: booking.rideId },
          data: {
            availableSeats: { decrement: 1 },
            status: booking.ride.availableSeats - 1 === 0 ? RideStatus.FULL : RideStatus.ACTIVE
          }
        });
        await tx.booking.update({ where: { id }, data: { status: "APPROVED" } });
        return tx.booking.findUniqueOrThrow({
          where: { id },
          include: { passenger: true, ride: { include: { ...rideInclude, driver: true } } }
        }).then((result) => ({ ...result, ride: { ...result.ride, ...updatedRide } }));
      });
    },
    rejectBooking: async (_: unknown, { id }: { id: string }, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const booking = await ctx.prisma.booking.findUnique({ where: { id }, include: { ride: true } });
      if (!booking) throw new GraphQLError("Booking not found");
      if (booking.ride.driverId !== user.id && user.role !== "ADMIN") throw new GraphQLError("Not allowed");
      return ctx.prisma.booking.update({
        where: { id },
        data: { status: "REJECTED" },
        include: { passenger: true, ride: { include: rideInclude } }
      });
    },
    createReview: async (_: unknown, args: { rideId: string; rating: number; comment: string }, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const data = reviewInputSchema.parse(args);
      const ride = await ctx.prisma.ride.findUnique({ where: { id: data.rideId } });
      if (!ride) throw new GraphQLError("Ride not found");
      const completedBooking = await ctx.prisma.booking.findFirst({
        where: { rideId: data.rideId, passengerId: user.id, status: "COMPLETED" }
      });
      if (!completedBooking) throw new GraphQLError("Only completed passengers can review this driver");
      return ctx.prisma.review.create({
        data: { ...data, reviewerId: user.id, driverId: ride.driverId },
        include: { reviewer: true, driver: true, ride: { include: rideInclude } }
      });
    },
    blockUser: async (_: unknown, { id, blocked }: { id: string; blocked: boolean }, ctx: GraphQLContext) => {
      const admin = requireAdmin(ctx);
      if (admin.id === id) throw new GraphQLError("Admins cannot block themselves");
      return ctx.prisma.user.update({ where: { id }, data: { isBlocked: blocked } });
    }
  },
  User: {
    driverRating: async (parent: { id: string }, _: unknown, ctx: GraphQLContext) => {
      const result = await ctx.prisma.review.aggregate({ where: { driverId: parent.id }, _avg: { rating: true } });
      return Number((result._avg.rating ?? 0).toFixed(2));
    },
    reviewCount: (parent: { id: string }, _: unknown, ctx: GraphQLContext) => ctx.prisma.review.count({ where: { driverId: parent.id } })
  },
  Ride: {
    pricePerSeat: (parent: { pricePerSeat: Prisma.Decimal | number }) => Number(parent.pricePerSeat),
    approvedCount: (parent: { bookings?: { status: BookingStatus }[] }) =>
      parent.bookings?.filter((booking) => booking.status === "APPROVED" || booking.status === "COMPLETED").length ?? 0
  }
};
