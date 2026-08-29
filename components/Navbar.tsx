"use client";

import Link from "next/link";

import { BookOpen, Heart, Home, Search, User } from "lucide-react";

import AuthButton from "@/components/AuthButton";

export default function Navbar() {
  return (
    <header className="navbar">
      {/* =====================================================
          LOGO
      ====================================================== */}
      <Link href="/" className="logo">
        <span className="logo-icon">🌙✨</span>

        <span>NicoMori</span>
      </Link>

      {/* =====================================================
          MAIN NAVIGATION
      ====================================================== */}
      <nav className="navbar-nav">
        <Link href="/" className="navbar-link">
          <Home size={17} />
          <span>Home</span>
        </Link>

        <Link href="/profile" className="navbar-link">
          <User size={17} />
          <span>Profile</span>
        </Link>

        <Link href="/browse" className="navbar-link">
          <BookOpen size={17} />
          <span>Browse</span>
        </Link>

        <Link href="/#search" className="navbar-link">
          <Search size={17} />
          <span>Search</span>
        </Link>

        <Link href="/profile/favorites" className="navbar-link">
          <Heart size={17} />
          <span>Favorites</span>
        </Link>
      </nav>

      {/* =====================================================
          ACCOUNT — FAR RIGHT
      ====================================================== */}
      <div className="navbar-account">
        <AuthButton />
      </div>
    </header>
  );
}
