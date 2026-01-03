
export interface User {
  email: string;
  ip: string;
  id: string;
}

export interface Character {
  name: string;
  description: string;
  role: string;
  motivation: string;
  conflict: string;
  characterArc: string;
}

export interface Scene {
  number: number;
  title: string;
  content: string;
  wordCount: number;
  durationMinutes: number;
}

export interface Episode {
  number: number;
  title: string;
  summary: string;
  scenes: Scene[];
  totalWordCount: number;
  totalDuration: number;
}

export interface Season {
  number: number;
  episodes: Episode[];
}

export interface WorldMap {
  geography: string;
  keyLocations: { name: string; description: string }[];
  visualDescription: string;
}

export interface Series {
  id: string;
  title: string;
  synopsis: string;
  worldBuilding: string;
  worldMap: WorldMap;
  genre: string;
  ageRating: string;
  language: string;
  allowProfanity: boolean;
  seasonsCount: number;
  episodesPerSeason: number;
  minutagem: number;
  characters: Character[];
  seasons: Season[];
  createdAt: string;
  userId: string;
  userEmail: string;
  userIp: string;
  isPartial?: boolean;
}

export interface GenerationParams {
  title: string;
  seasons: number;
  episodes: number;
  duration: number;
  plot: string;
  characters: string;
  genre: string;
  ageRating: string;
  language: string;
  allowProfanity: boolean;
}

export interface GenerationProgress {
  status: string;
  percentage: number;
  estimatedTimeRemaining: string;
}

export interface RecoveryState {
  params: GenerationParams;
  bible: any;
  accumulatedSeasons: Season[];
  currentSeasonIdx: number;
  currentEpisodeIdx: number;
  timestamp: string;
}
