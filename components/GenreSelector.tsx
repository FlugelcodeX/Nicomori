"use client";

import { ChevronDown } from "lucide-react";

interface GenreSelectorProps {
  value: string;
  onChange: (value: string) => void;
}

const genres = [
  "All Genres",
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Romance",
  "Mystery",
  "Psychological",
  "School Life",
  "Sci-Fi",
  "Sports",
  "Historical",
  "Horror",
];

export default function GenreSelector({ value, onChange }: GenreSelectorProps) {
  return (
    <div className="genre-selector">
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {genres.map((genre) => (
          <option key={genre} value={genre}>
            {genre}
          </option>
        ))}
      </select>

      <ChevronDown size={16} />
    </div>
  );
}
