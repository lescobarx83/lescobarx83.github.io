export type MascotAvatarId = "capybara" | "sloth";

export interface AvatarDefinition {
  id: string;
  nameKey: string;
  icon: string;
}

export const AVATAR_DEFINITIONS: AvatarDefinition[] = [
  {
    id: "capybara",
    nameKey: "avatars.capybara",
    icon: "assets/profile_picture_capybara_eyes_open.png",
  },
  {
    id: "sloth",
    nameKey: "avatars.sloth",
    icon: "assets/profile_picture_sloth_eyes_open.png",
  },
  {
    id: "owl",
    nameKey: "profile.pictures.owl",
    icon: "assets/OWL.JPG",
  },
  {
    id: "fox",
    nameKey: "profile.pictures.fox",
    icon: "assets/FOX.jpg",
  },
  {
    id: "axolotl",
    nameKey: "profile.pictures.axolotl",
    icon: "assets/AXOL.jpg",
  },
];

export function normalizeMascotAvatar(avatarId?: string | null): MascotAvatarId {
  const low = String(avatarId || "").trim().toLowerCase();
  return low.includes("sloth") ? "sloth" : "capybara";
}

export function getFrontSprite(avatarId?: string): string {
  return normalizeMascotAvatar(avatarId) === "sloth"
    ? "assets/sloth-front.png"
    : "assets/battle_sprite_front_capybara.png";
}

export function getBackSprite(avatarId?: string): string {
  return normalizeMascotAvatar(avatarId) === "sloth"
    ? "assets/sloth-back.png"
    : "assets/battle_sprite_back_capybara.png";
}

export function getQuestionSprite(avatarId?: string): string {
  return normalizeMascotAvatar(avatarId) === "sloth"
    ? "assets/sloth-question.png"
    : "assets/capybara-question.png";
}

export function getAvatarPath(avatarId?: string): string {
  const low = String(avatarId || "").trim().toLowerCase();
  if (!low) return "assets/profile_picture_capybara_eyes_open.png";
  if (low === "owl") return "assets/OWL.JPG";
  if (low === "fox") return "assets/FOX.jpg";
  if (low === "axol" || low === "axolotl") return "assets/AXOL.jpg";
  if (low.includes("sloth")) return "assets/profile_picture_sloth_eyes_open.png";
  return "assets/profile_picture_capybara_eyes_open.png";
}
