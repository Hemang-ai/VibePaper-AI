export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
}

export type AspectRatio = "9:16" | "16:9" | "3:4" | "4:3" | "1:1";

export const aspectRatios: AspectRatio[] = ["9:16", "16:9", "3:4", "4:3", "1:1"];

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string; // URL to avatar image
}

export interface HistoryItem {
  id: string;
  prompt: string;
  aspectRatio: AspectRatio;
  numberOfImages: number;
  images: GeneratedImage[]; // The generated images
  createdAt: number; // Timestamp
  baseImage?: string; // Base64 URL of the uploaded image
}
