import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { localDb } from "../services/localDb";

export type AvatarType = "capybara" | "sloth";

interface AvatarAssets {
  open: string;
  closed: string;
  wink: string;
}

interface AvatarContextType {
  currentAvatar: AvatarType;
  setAvatar: (avatar: AvatarType) => void;
  getAvatarAssets: () => AvatarAssets;
}

const AvatarContext = createContext<AvatarContextType | undefined>(undefined);

function readActiveAvatar(): AvatarType {
  try {
    const uid = localDb.getActiveUserId();
    const prof = localDb.getStudentProfile(uid);
    if (prof?.mascotType) {
      return String(prof.mascotType).toLowerCase().includes("sloth") ? "sloth" : "capybara";
    }
    const saved = localStorage.getItem("user_avatar");
    if (saved === "sloth" || saved === "capybara") return saved;
  } catch {
    // Ignore
  }
  return "capybara";
}

export const AvatarProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [currentAvatar, setCurrentAvatar] = useState<AvatarType>(() => readActiveAvatar());

  useEffect(() => {
    const syncAvatar = () => {
      setCurrentAvatar(readActiveAvatar());
    };
    syncAvatar();
    window.addEventListener("arenai-auth-change", syncAvatar);
    window.addEventListener("arenai-db-hydrated", syncAvatar);
    window.addEventListener("storage", syncAvatar);
    return () => {
      window.removeEventListener("arenai-auth-change", syncAvatar);
      window.removeEventListener("arenai-db-hydrated", syncAvatar);
      window.removeEventListener("storage", syncAvatar);
    };
  }, []);

  const setAvatar = (avatar: AvatarType) => {
    setCurrentAvatar(avatar);
    localStorage.setItem("user_avatar", avatar);
    localStorage.setItem("selected_avatar", avatar);
    const uid = localDb.getActiveUserId();
    const bridge = (window as any).__arenaiBridge;
    if (bridge?.updateStudentProfile) {
      bridge.updateStudentProfile(uid, { mascotType: avatar });
    } else {
      localDb.updateStudentProfile(uid, { mascotType: avatar });
    }
  };

  const getAvatarAssets = (): AvatarAssets => {
    if (currentAvatar === "sloth") {
      return {
        open: "assets/profile_picture_sloth_eyes_open.png",
        closed: "assets/profile_picture_sloth_eyes_closed.png",
        wink: "assets/profile_picture_sloth_winking.png",
      };
    }
    return {
      open: "assets/profile_picture_capybara_eyes_open.png",
      closed: "assets/profile_picture_capybara_eyes_closed.png",
      wink: "assets/profile_picture_capybara_wink.png",
    };
  };

  return (
    <AvatarContext.Provider
      value={{ currentAvatar, setAvatar, getAvatarAssets }}
    >
      {children}
    </AvatarContext.Provider>
  );
};

export const useAvatar = () => {
  const context = useContext(AvatarContext);
  if (!context) {
    throw new Error("useAvatar must be used within an AvatarProvider");
  }
  return context;
};
