"use client";

import { useEffect, useState } from "react";

import ContinueReading from "@/components/ContinueReading";

export default function ContinuePage() {
  return (
    <main className="profile-page">
      <section className="profile-header">
        <p className="eyebrow">YOUR FOREST</p>

        <h1>Continue Reading</h1>
      </section>

      <ContinueReading />
    </main>
  );
}
