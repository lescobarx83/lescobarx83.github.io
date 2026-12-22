import React from "react";
import { IonButton, IonIcon, IonModal } from "@ionic/react";
import { arrowForward } from "ionicons/icons";
import { useHistory } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  getProfilePicturePath,
  useProfilePicture,
} from "../context/ProfilePictureContext";
import "./BattleResultModal.css";

interface BattleResultPlayer {
  name?: string;
  profilePicture?: string;
}

interface BattleResultModalProps {
  isOpen: boolean;
  winnerId: string | null;
  myId: string | null;
  players: Record<string, BattleResultPlayer>;
  battleStats: {
    winRate: number;
    streak: number;
  };
  xpGained: number;
  disconnectMessage?: string;
  onDismiss?: () => void;
}

const BattleResultModal: React.FC<BattleResultModalProps> = ({
  isOpen,
  winnerId,
  myId,
  players,
  battleStats,
  xpGained,
  disconnectMessage,
  onDismiss,
}) => {
  const history = useHistory();
  const { t } = useTranslation();
  const { getProfilePicPath } = useProfilePicture();

  const opponentId = Object.keys(players).find((id) => id !== myId);
  const opponent = opponentId ? players[opponentId] : null;
  const me = myId ? players[myId] : null;

  const isWin = winnerId === myId;
  const isDraw = winnerId === "draw" || winnerId === null;
  const outcomeClass = isWin ? "win" : isDraw ? "tie" : "loss";
  const outcomeText = isWin
    ? t("battle.youWon")
    : isDraw
      ? t("battle.draw")
      : t("battle.youLost");
  const quoteText = isWin
    ? t("battle.quoteWin")
    : isDraw
      ? t("battle.quoteDraw")
      : t("battle.quoteLoss");

  const handleReturn = () => {
    onDismiss?.();
    history.replace("/battlelobby");
  };

  return (
    <IonModal
      isOpen={isOpen}
      className="battle-result-modal"
      backdropDismiss={false}
    >
      <div className="new-result-container">
        {disconnectMessage && (
          <div className="brm-disconnect-badge">{disconnectMessage}</div>
        )}

        <div className="matchup-header">
          <div className="player-side left">
            <img
              src={getProfilePicturePath(opponent?.profilePicture || "axolotl")}
              alt={opponent?.name || t("battle.opponent")}
              className="player-avatar"
            />
            <span className="player-name-left">
              {opponent?.name || t("battle.opponent")}
            </span>
          </div>

          <span className="vs-icon" aria-hidden="true">
            ⚔️
          </span>

          <div className="player-side right">
            <img
              src={getProfilePicPath()}
              alt={me?.name || t("battle.you")}
              className="player-avatar"
            />
            <span className="player-name-right">
              {me?.name || t("battle.you")}
            </span>
          </div>
        </div>

        <div className={`battle-outcome ${outcomeClass}`}>{outcomeText}</div>
        <p className="motivational-text">{quoteText}</p>

        <div className="brm-stats-cards">
          <div className="brm-stat-card">
            <span className="brm-stat-value">{battleStats.winRate}%</span>
            <span className="brm-stat-label">{t("battle.winRate")}</span>
          </div>
          <div className="brm-stat-card">
            <span className="brm-stat-value">🔥 {battleStats.streak}</span>
            <span className="brm-stat-label">{t("battle.streak")}</span>
          </div>
          <div className="brm-stat-card xp-card">
            <span className="brm-stat-value">+{xpGained}</span>
            <span className="brm-stat-label">{t("battle.xp")}</span>
          </div>
        </div>

        <IonButton
          expand="block"
          className="lobby-return-btn"
          onClick={handleReturn}
        >
          {t("battle.backToLobby")}
          <IonIcon icon={arrowForward} slot="end" />
        </IonButton>
      </div>
    </IonModal>
  );
};

export default BattleResultModal;
