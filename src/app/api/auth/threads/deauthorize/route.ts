import { NextResponse } from "next/server";

export async function POST() {
  console.log("Threads deauthorize callback received");
  return NextResponse.json({
    success: true,
    message: "Threads account deauthorized successfully",
  });
}

export async function GET() {
  return NextResponse.json({
    success: true,
    message: "Threads deauthorize endpoint active",
  });
}
