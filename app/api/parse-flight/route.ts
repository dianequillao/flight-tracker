import { NextRequest, NextResponse } from "next/server";
import { mockParseFlightScreenshot } from "@/lib/mockVision";
import { lookupDemoScreenshotData } from "@/lib/demoScreenshotData";
import { LegLabel } from "@/lib/types";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get("screenshot");
  const legLabel = (formData.get("legLabel") as LegLabel | null) ?? "Outbound";

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No screenshot file provided" }, { status: 400 });
  }

  if (file.size === 0) {
    return NextResponse.json({ error: "Uploaded file is empty" }, { status: 400 });
  }

  try {
    const parsed_data = lookupDemoScreenshotData(file.name, legLabel) ?? (await mockParseFlightScreenshot());
    return NextResponse.json({ parsed_data });
  } catch (err) {
    console.error("Failed to parse flight screenshot", err);
    return NextResponse.json({ error: "Failed to parse screenshot" }, { status: 500 });
  }
}
