import type { Metadata } from "next";
import { LabelPage } from "@/components/labels/label-page";
import { SampleWax } from "./wax";

// What a shop's ski label opens, as a sample to print and scan: everything
// here is made up, and nothing is read. Drawn by the same card as a real one.
export const metadata: Metadata = { title: "Sample ski label · My Wax Planner", robots: { index: false, follow: false } };

export default function SampleLabelPage() {
  return (
    <LabelPage
      shop={{ name: "Sample Ski Shop", website: "https://www.example.com" }}
      logo={
        <svg viewBox="0 0 52 52" aria-hidden className="size-14 shrink-0 text-accent">
          <circle cx="26" cy="26" r="26" fill="currentColor" />
          <path d="M9 37 22 15l7 11 4-6 10 17z" fill="var(--surface)" />
        </svg>
      }
      ski={{ brand: "Sample", model: "Skate Pro", code: "K7M4QX" }}
      wax={<SampleWax />}
      day="Saturday 2 January 2027"
      venue="Sovereign Lake Nordic Centre"
      ahead
      conditions={{ air_temp_c: -7, snow_temp_c: -9, snow_temp_estimated: false, snow_type: "fine_grained", snow_humidity_band: "mid" }}
      note="This is a sample: the shop, the skis, the wax job and the conditions are made up."
    />
  );
}
