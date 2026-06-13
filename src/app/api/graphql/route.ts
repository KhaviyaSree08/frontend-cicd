import { ApolloServer } from "@apollo/server";
import { NextRequest } from "next/server";
import { typeDefs } from "@/graphql/schema/typeDefs";
import { resolvers } from "@/graphql/resolvers";
import { createContext } from "@/graphql/context/context";

const server = new ApolloServer({ typeDefs, resolvers });
const serverStart = server.start();

type GraphQLBody = {
  query?: string;
  variables?: Record<string, unknown>;
  operationName?: string;
};

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("query");
  const variablesParam = req.nextUrl.searchParams.get("variables");
  const operationName = req.nextUrl.searchParams.get("operationName") ?? undefined;

  if (!query) {
    return Response.json({ error: "GraphQL query is required" }, { status: 400 });
  }

  const variables = variablesParam ? (JSON.parse(variablesParam) as Record<string, unknown>) : undefined;
  return executeGraphQL(req, { query, variables, operationName });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as GraphQLBody;
  return executeGraphQL(req, body);
}

async function executeGraphQL(req: NextRequest, body: GraphQLBody) {
  if (!body.query) {
    return Response.json({ errors: [{ message: "GraphQL query is required" }] }, { status: 400 });
  }

  await serverStart;
  const result = await server.executeOperation(
    {
      query: body.query,
      variables: body.variables,
      operationName: body.operationName
    },
    { contextValue: await createContext(req) }
  );

  if (result.body.kind === "single") {
    const status = result.body.singleResult.errors?.length ? 400 : 200;
    return Response.json(result.body.singleResult, { status });
  }

  return Response.json({ errors: [{ message: "Incremental GraphQL responses are not supported by this endpoint" }] }, { status: 501 });
}
