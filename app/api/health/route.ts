import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ status: "ok", service: "adlume-vision-mvp", runtime: "nextjs" });
}
