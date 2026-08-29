import { supabase } from "@/lib/supabase";

/* =========================================================
   TYPES
========================================================= */

export interface SavedProgress {
  id?: string;
  user_id: string;
  manga_id: string;
  manga_title: string;
  manga_cover: string | null;
  chapter_id: string;
  chapter_number: string | null;
  chapter_title: string | null;
  current_page: number;
  total_pages: number;
  completed: boolean;
  updated_at?: string;
}

export interface FavoriteManga {
  id?: string;
  user_id: string;
  manga_id: string;
  manga_title: string;
  manga_cover: string | null;
  created_at?: string;
}

export interface ReadingHistory {
  id?: string;
  user_id: string;
  manga_id: string;
  manga_title: string;
  manga_cover: string | null;
  chapter_id: string;
  chapter_number: string | null;
  chapter_title: string | null;
  completed: boolean;
  read_at?: string;
}

/* =========================================================
   USER
========================================================= */

export async function getCurrentUser() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    console.error("Failed to get user:", error);
    return null;
  }

  return user;
}

/* =========================================================
   READING PROGRESS
========================================================= */

export async function saveReadingProgress(
  progress: Omit<SavedProgress, "user_id">,
) {
  const user = await getCurrentUser();

  if (!user) {
    return {
      data: null,
      error: new Error("Not signed in"),
    };
  }

  return supabase
    .from("reading_progress")
    .upsert(
      {
        ...progress,
        user_id: user.id,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "user_id,chapter_id",
      },
    )
    .select()
    .single();
}

export async function getContinueReading() {
  const user = await getCurrentUser();

  if (!user) {
    return [];
  }

  const { data, error } = await supabase
    .from("reading_progress")
    .select("*")
    .eq("user_id", user.id)
    .eq("completed", false)
    .order("updated_at", {
      ascending: false,
    })
    .limit(10);

  if (error) {
    console.error("Failed to load Continue Reading:", error);
    return [];
  }

  return (data || []) as SavedProgress[];
}

/* =========================================================
   FAVORITES
========================================================= */

export async function isFavorite(mangaId: string) {
  const user = await getCurrentUser();

  if (!user) {
    return false;
  }

  const { data, error } = await supabase
    .from("favorites")
    .select("id")
    .eq("user_id", user.id)
    .eq("manga_id", mangaId)
    .maybeSingle();

  if (error) {
    console.error("Failed to check favorite:", error);
    return false;
  }

  return Boolean(data);
}

/* ---------------------------------------------------------
   ADD FAVORITE
--------------------------------------------------------- */

export async function addFavorite(manga: {
  id: string;
  title: string;
  cover?: string;
}) {
  const user = await getCurrentUser();

  if (!user) {
    return {
      data: null,
      error: new Error("Not signed in"),
    };
  }

  const result = await supabase
    .from("favorites")
    .upsert(
      {
        user_id: user.id,
        manga_id: manga.id,
        manga_title: manga.title,
        manga_cover: manga.cover || null,
      },
      {
        onConflict: "user_id,manga_id",
      },
    )
    .select()
    .single();

  if (result.error) {
    console.error("Failed to add favorite:", result.error);
  }

  return result;
}

/* ---------------------------------------------------------
   REMOVE FAVORITE
--------------------------------------------------------- */

export async function removeFavorite(mangaId: string) {
  const user = await getCurrentUser();

  if (!user) {
    return {
      data: null,
      error: new Error("Not signed in"),
    };
  }

  const result = await supabase
    .from("favorites")
    .delete()
    .eq("user_id", user.id)
    .eq("manga_id", mangaId);

  if (result.error) {
    console.error("Failed to remove favorite:", result.error);
  }

  return result;
}

/* ---------------------------------------------------------
   GET FAVORITES
--------------------------------------------------------- */

export async function getFavorites() {
  const user = await getCurrentUser();

  if (!user) {
    return [];
  }

  const { data, error } = await supabase
    .from("favorites")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    console.error("Failed to load favorites:", error);
    return [];
  }

  return (data || []) as FavoriteManga[];
}

/* =========================================================
   HISTORY
========================================================= */

export async function saveReadingHistory(history: {
  manga_id: string;
  manga_title: string;
  manga_cover: string | null;
  chapter_id: string;
  chapter_number: string | null;
  chapter_title: string | null;
  completed: boolean;
}) {
  const user = await getCurrentUser();

  if (!user) {
    return;
  }

  const { error } = await supabase.from("reading_history").upsert(
    {
      ...history,
      user_id: user.id,
      read_at: new Date().toISOString(),
    },
    {
      onConflict: "user_id,chapter_id",
    },
  );

  if (error) {
    console.error("Failed to save reading history:", error);
  }
}

export async function getReadingHistory() {
  const user = await getCurrentUser();

  if (!user) {
    return [];
  }

  const { data, error } = await supabase
    .from("reading_history")
    .select("*")
    .eq("user_id", user.id)
    .order("read_at", {
      ascending: false,
    })
    .limit(100);

  if (error) {
    console.error("Failed to load reading history:", error);
    return [];
  }

  return (data || []) as ReadingHistory[];
}

/* =========================================================
   MATURE CONTENT
========================================================= */

/*
 * Mature content is stored directly inside
 * Supabase Auth user_metadata.
 *
 * This avoids relying on the profiles table and
 * avoids profiles-table RLS issues on Vercel.
 *
 * Stored value:
 *
 * user.user_metadata.mature_content
 */

/* ---------------------------------------------------------
   GET MATURE CONTENT PREFERENCE
--------------------------------------------------------- */

export async function getMaturePreference(): Promise<boolean> {
  const user = await getCurrentUser();

  if (!user) {
    return false;
  }

  return user.user_metadata?.mature_content === true;
}

/* ---------------------------------------------------------
   SET MATURE CONTENT PREFERENCE
--------------------------------------------------------- */

export async function setMaturePreference(enabled: boolean) {
  const user = await getCurrentUser();

  if (!user) {
    console.error("MATURE DEBUG: No authenticated user");

    return {
      data: null,
      error: new Error("Not signed in"),
    };
  }

  console.log("MATURE DEBUG: Updating user metadata", {
    userId: user.id,
    enabled,
  });

  const { data, error } = await supabase.auth.updateUser({
    data: {
      mature_content: enabled,
    },
  });

  if (error) {
    console.error("MATURE DEBUG: Failed to update preference:", {
      message: error.message,
      status: error.status,
      name: error.name,
    });
  } else {
    console.log("MATURE DEBUG: Preference updated successfully:", {
      enabled,
    });
  }

  return {
    data,
    error,
  };
}
