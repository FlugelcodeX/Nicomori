"use client";

import { LogIn, LogOut, User } from "lucide-react";

import { useEffect, useState } from "react";

import { supabase } from "@/lib/supabase";

import AuthModal from "@/components/AuthModal";

export default function AuthButton() {
  const [user, setUser] = useState<any>(null);

  const [showAuth, setShowAuth] = useState(false);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadUser() {
      const { data } = await supabase.auth.getUser();

      if (mounted) {
        setUser(data.user);
        setLoading(false);
      }
    }

    loadUser();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      },
    );

    return () => {
      mounted = false;

      authListener.subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();

    setUser(null);
  }

  if (loading) {
    return <div className="login-button">...</div>;
  }

  if (user) {
    const emailName = user.email?.split("@")[0] || "Reader";

    return (
      <button
        className="account-button"
        onClick={handleLogout}
        title="Sign out">
        <User size={17} />

        <span>{emailName}</span>

        <LogOut size={15} />
      </button>
    );
  }

  return (
    <>
      <button className="login-button" onClick={() => setShowAuth(true)}>
        <LogIn size={17} />

        <span>Sign In</span>
      </button>

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </>
  );
}
