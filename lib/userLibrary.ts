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
  try {
    // Check whether an authentication session exists first.
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) {
      console.error("Failed to retrieve auth session:", sessionError);
      return null;
    }

    // No session means the visitor is currently a guest.
    if (!session) {
      return null;
    }

    // Verify the authenticated user with Supabase.
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      console.error("Failed to get user:", error);
      return null;
    }

    return user;
  } catch (error) {
    console.error("Unexpected authentication error:", error);
    return null;
  }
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

/*
 * Favorites are stored in Supabase Auth user_metadata.
 *
 * This is intentionally handled the same way as the
 * mature_content preference.
 *
 * user.user_metadata.favorites
 */

/* ---------------------------------------------------------
   NORMALIZE FAVORITES
--------------------------------------------------------- */

function getStoredFavorites(user: any): FavoriteManga[] {
  const stored = user?.user_metadata?.favorites;

  if (!stored) {
    return [];
  }

  if (!Array.isArray(stored)) {
    return [];
  }

  return stored
    .filter((favorite: any) => {
      return (
        favorite &&
        typeof favorite.manga_id === "string" &&
        typeof favorite.manga_title === "string"
      );
    })
    .map((favorite: any) => ({
      id: favorite.id,
      user_id: favorite.user_id || user.id,
      manga_id: favorite.manga_id,
      manga_title: favorite.manga_title,
      manga_cover:
        typeof favorite.manga_cover === "string" ? favorite.manga_cover : null,
      created_at:
        typeof favorite.created_at === "string"
          ? favorite.created_at
          : undefined,
    }));
}

/* ---------------------------------------------------------
   CHECK FAVORITE
--------------------------------------------------------- */

export async function isFavorite(mangaId: string): Promise<boolean> {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return false;
    }

    const favorites = getStoredFavorites(user);

    return favorites.some((favorite) => favorite.manga_id === mangaId);
  } catch (error) {
    console.error("Failed to check favorite:", error);

    return false;
  }
}

/* ---------------------------------------------------------
   ADD FAVORITE
--------------------------------------------------------- */

export async function addFavorite(manga: {
  id: string;
  title: string;
  cover?: string;
}) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      console.error("FAVORITE DEBUG: No authenticated user");

      return {
        data: null,
        error: new Error("Not signed in"),
      };
    }

    const favorites = getStoredFavorites(user);

    const alreadyExists = favorites.some(
      (favorite) => favorite.manga_id === manga.id,
    );

    if (alreadyExists) {
      console.log("FAVORITE DEBUG: Already favorited", manga.id);

      return {
        data: favorites,
        error: null,
      };
    }

    const newFavorite: FavoriteManga = {
      user_id: user.id,
      manga_id: manga.id,
      manga_title: manga.title,
      manga_cover: manga.cover || null,
      created_at: new Date().toISOString(),
    };

    const updatedFavorites = [newFavorite, ...favorites];

    console.log("FAVORITE DEBUG: Saving favorite", {
      userId: user.id,
      mangaId: manga.id,
      title: manga.title,
    });

    const { data, error } = await supabase.auth.updateUser({
      data: {
        favorites: updatedFavorites,
      },
    });

    if (error) {
      console.error("FAVORITE DEBUG: Supabase update failed", {
        message: error.message,
        status: error.status,
        name: error.name,
      });

      return {
        data: null,
        error,
      };
    }

    console.log("FAVORITE DEBUG: Successfully saved");

    return {
      data: data.user?.user_metadata?.favorites ?? updatedFavorites,
      error: null,
    };
  } catch (error) {
    console.error("FAVORITE DEBUG: Unexpected error:", error);

    return {
      data: null,
      error:
        error instanceof Error ? error : new Error("Failed to update favorite"),
    };
  }
}

/* ---------------------------------------------------------
   REMOVE FAVORITE
--------------------------------------------------------- */

export async function removeFavorite(mangaId: string) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      console.error("FAVORITE DEBUG: No authenticated user");

      return {
        data: null,
        error: new Error("Not signed in"),
      };
    }

    const favorites = getStoredFavorites(user);

    const updatedFavorites = favorites.filter(
      (favorite) => favorite.manga_id !== mangaId,
    );

    console.log("FAVORITE DEBUG: Removing favorite", {
      userId: user.id,
      mangaId,
    });

    const { data, error } = await supabase.auth.updateUser({
      data: {
        favorites: updatedFavorites,
      },
    });

    if (error) {
      console.error("FAVORITE DEBUG: Supabase update failed", {
        message: error.message,
        status: error.status,
        name: error.name,
      });

      return {
        data: null,
        error,
      };
    }

    console.log("FAVORITE DEBUG: Successfully removed");

    return {
      data: data.user?.user_metadata?.favorites ?? updatedFavorites,
      error: null,
    };
  } catch (error) {
    console.error("FAVORITE DEBUG: Unexpected error:", error);

    return {
      data: null,
      error:
        error instanceof Error ? error : new Error("Failed to update favorite"),
    };
  }
}

/* ---------------------------------------------------------
   GET FAVORITES
--------------------------------------------------------- */

export async function getFavorites(): Promise<FavoriteManga[]> {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return [];
    }

    return getStoredFavorites(user);
  } catch (error) {
    console.error("Failed to load favorites:", error);

    return [];
  }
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
