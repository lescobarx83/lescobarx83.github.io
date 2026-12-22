import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { getApiUrl } from "../config/api";
import { localDb } from "../services/localDb";

export type ProfilePictureId = "axolotl" | "fox" | "owl";

export interface ProfilePictureOption {
  id: ProfilePictureId;
  nameKey: string;
  name: string;
  path: string;
}

export const PROFILE_PICTURES: ProfilePictureOption[] = [
  {
    id: "axolotl",
    nameKey: "profile.pictures.axolotl",
    name: "Axolotl",
    path: "assets/AXOL.jpg",
  },
  {
    id: "fox",
    nameKey: "profile.pictures.fox",
    name: "Fox",
    path: "assets/FOX.jpg",
  },
  {
    id: "owl",
    nameKey: "profile.pictures.owl",
    name: "Owl",
    path: "assets/OWL.JPG",
  },
];

export function isValidProfilePictureId(
  id?: string | null
): id is ProfilePictureId {
  return typeof id === "string" && PROFILE_PICTURES.some((p) => p.id === id);
}

export function getDefaultProfilePictureId(
  userId?: number | string | null
): ProfilePictureId {
  const n = Number(userId);
  if (!Number.isFinite(n)) return PROFILE_PICTURES[0].id;
  return PROFILE_PICTURES[Math.abs(Math.trunc(n)) % PROFILE_PICTURES.length].id;
}

export function getProfilePicturePath(id?: string): string {
  if (!id) return PROFILE_PICTURES[0].path;
  const pic = PROFILE_PICTURES.find((p) => p.id === id);
  return pic?.path || PROFILE_PICTURES[0].path;
}

function readActiveProfilePic(): ProfilePictureId {
  try {
    const userDataRaw = localStorage.getItem("userData");
    const userData = userDataRaw ? JSON.parse(userDataRaw) : null;
    const uid = Number(
      userData?.id ?? userData?.id_user ?? localDb.getActiveUserId()
    );

    const prof = localDb.getStudentProfile(uid);
    if (isValidProfilePictureId(prof?.profilePicture)) {
      return prof.profilePicture;
    }

    if (isValidProfilePictureId(userData?.profilePicture)) {
      return userData.profilePicture;
    }
    if (isValidProfilePictureId(userData?.profile_picture_name)) {
      return userData.profile_picture_name;
    }

    return getDefaultProfilePictureId(uid);
  } catch {
    return PROFILE_PICTURES[0].id;
  }
}

interface ProfilePictureContextType {
  currentProfilePic: string;
  setProfilePic: (id: string) => void;
  getProfilePicPath: (id?: string) => string;
  availablePictures: ProfilePictureOption[];
}

const ProfilePictureContext = createContext<
  ProfilePictureContextType | undefined
>(undefined);

export const ProfilePictureProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [currentProfilePic, setCurrentProfilePic] = useState<string>(() =>
    readActiveProfilePic()
  );

  useEffect(() => {
    const sync = () => {
      setCurrentProfilePic(readActiveProfilePic());
    };
    window.addEventListener("arenai-auth-change", sync);
    window.addEventListener("arenai-db-hydrated", sync);
    window.addEventListener("arenai-profile-pic-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("arenai-auth-change", sync);
      window.removeEventListener("arenai-db-hydrated", sync);
      window.removeEventListener("arenai-profile-pic-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const setProfilePic = useCallback((id: string) => {
    if (!isValidProfilePictureId(id)) return;
    setCurrentProfilePic(id);

    const uid = localDb.getActiveUserId();
    localDb.updateStudentProfile(uid, { profilePicture: id });

    try {
      const userDataRaw = localStorage.getItem("userData");
      if (userDataRaw) {
        const user = JSON.parse(userDataRaw);
        user.profilePicture = id;
        user.profile_picture_name = id;
        localStorage.setItem("userData", JSON.stringify(user));
      }
    } catch {
      // ignore storage errors
    }

    window.dispatchEvent(
      new CustomEvent("arenai-profile-pic-change", {
        detail: { userId: uid, profilePicture: id },
      })
    );

    const authToken = (() => {
      try {
        return localStorage.getItem("authToken");
      } catch {
        return null;
      }
    })();

    fetch(getApiUrl("/api/users/profile"), {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: JSON.stringify({ profilePicture: id }),
    }).catch(() => {
      // local persistence already succeeded
    });
  }, []);

  const getProfilePicPath = useCallback(
    (id?: string): string => getProfilePicturePath(id || currentProfilePic),
    [currentProfilePic]
  );

  return (
    <ProfilePictureContext.Provider
      value={{
        currentProfilePic,
        setProfilePic,
        getProfilePicPath,
        availablePictures: PROFILE_PICTURES,
      }}
    >
      {children}
    </ProfilePictureContext.Provider>
  );
};

export const useProfilePicture = () => {
  const ctx = useContext(ProfilePictureContext);
  if (!ctx) {
    throw new Error(
      "useProfilePicture must be used within a ProfilePictureProvider"
    );
  }
  return ctx;
};
