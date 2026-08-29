"use client";

import Link from "next/link";
import { BookOpen, Heart, History, LogOut, ShieldCheck } from "lucide-react";

import { useEffect, useState } from "react";

import { supabase } from "@/lib/supabase";

import {
  getCurrentUser,
  getMaturePreference,
  setMaturePreference,
} from "@/lib/userLibrary";

export default function ProfilePage() {
  const [email, setEmail] = useState("");

  const [mature, setMature] = useState(false);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  /* =========================================================
     LOAD PROFILE
  ========================================================= */

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      try {
        const user = await getCurrentUser();

        if (!user) {
          window.location.href = "/";
          return;
        }

        if (!mounted) {
          return;
        }

        setEmail(user.email || "");

        /*
         * Load the saved 18+ preference from Supabase.
         *
         * This is important because React state resets
         * when the page is reloaded.
         */
        const preference = await getMaturePreference();

        if (!mounted) {
          return;
        }

        setMature(preference === true);
      } catch (error) {
        console.error("Failed to load profile:", error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      mounted = false;
    };
  }, []);

  /* =========================================================
     TOGGLE MATURE CONTENT
  ========================================================= */

  async function toggleMature() {
    if (saving) {
      return;
    }

    const nextValue = !mature;

    setSaving(true);

    try {
      /*
       * Save the new value to Supabase FIRST.
       *
       * If this succeeds, then update the local UI.
       */
      const { error } = await setMaturePreference(nextValue);

      if (error) {
        throw error;
      }

      /*
       * Supabase successfully saved it.
       *
       * This means the setting will survive
       * page reloads and new sessions.
       */
      setMature(nextValue);
    } catch (error) {
      console.error("Mature preference error:", error);

      alert("Could not update the mature content setting.");
    } finally {
      setSaving(false);
    }
  }

  /* =========================================================
     SIGN OUT
  ========================================================= */

  async function signOut() {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error("Sign out error:", error);
    }

    window.location.href = "/";
  }

  /* =========================================================
     LOADING
  ========================================================= */

  if (loading) {
    return (
      <main className="profile-page">
        <p>Loading profile...</p>
      </main>
    );
  }

  /* =========================================================
     PAGE
  ========================================================= */

  return (
    <main className="profile-page">
      {/* =====================================================
          HEADER
      ===================================================== */}

      <section className="profile-header">
        <p className="eyebrow">YOUR NICOMORI ACCOUNT</p>

        <h1>Profile</h1>

        <p>{email}</p>
      </section>

      {/* =====================================================
          PROFILE LINKS
      ===================================================== */}

      <section className="profile-grid">
        <Link href="/profile/continue" className="profile-card">
          <BookOpen size={24} />

          <div>
            <h2>Continue Reading</h2>

            <p>Continue your unfinished chapters.</p>
          </div>
        </Link>

        <Link href="/profile/favorites" className="profile-card">
          <Heart size={24} />

          <div>
            <h2>Favorites</h2>

            <p>Your saved manga and manhwa.</p>
          </div>
        </Link>

        <Link href="/profile/history" className="profile-card">
          <History size={24} />

          <div>
            <h2>Reading History</h2>

            <p>See everything you've read.</p>
          </div>
        </Link>
      </section>

      {/* =====================================================
          MATURE CONTENT
      ===================================================== */}

      <section className="profile-settings">
        <div className="setting-row">
          <div>
            <div className="setting-title">
              <ShieldCheck size={20} />
              Mature Content
            </div>

            <p>Enable 18+ content from MangaDex.</p>
          </div>

          <button
            type="button"
            onClick={toggleMature}
            disabled={saving}
            className={`setting-toggle ${
              mature ? "setting-toggle-active" : ""
            }`}>
            <span />

            {saving ? "Saving..." : mature ? "18+ Enabled" : "18+ Disabled"}
          </button>
        </div>
      </section>

      {/* =====================================================
          SIGN OUT
      ===================================================== */}

      <button type="button" onClick={signOut} className="signout-button">
        <LogOut size={18} />
        Sign Out
      </button>
    </main>
  );
}
