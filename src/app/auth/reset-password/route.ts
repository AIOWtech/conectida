import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  return NextResponse.redirect(new URL("/login?message=Use+the+password+reset+link+from+your+email", url.origin));
}
