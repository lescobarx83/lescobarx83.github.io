import React, { useState, useEffect } from 'react';
import {
    IonModal,
    IonContent,
    IonButton,
    IonIcon
} from '@ionic/react';
import { checkmarkCircle } from 'ionicons/icons';
import { useTranslation } from 'react-i18next';
import { useTheme, Theme, THEME_REGISTRY, getThemeInfo } from '../context/ThemeContext';
import './ThemeSelectionModal.css';

interface ThemeSelectionModalProps {
    isOpen: boolean;
    onDismiss: () => void;
    onThemeSelected: (theme: Theme) => void;
}

const ThemeSelectionModal: React.FC<ThemeSelectionModalProps> = ({
    isOpen,
    onDismiss,
    onThemeSelected
}) => {
    const { t } = useTranslation();
    const { theme, setTheme } = useTheme();
    const [selectedTheme, setSelectedTheme] = useState<Theme>(theme);

    useEffect(() => {
        if (isOpen) {
            setSelectedTheme(theme);
        }
    }, [isOpen, theme]);

    const handleConfirm = () => {
        setTheme(selectedTheme);
        onThemeSelected(selectedTheme);
    };

    const handleSelect = (nextTheme: Theme) => {
        setSelectedTheme(nextTheme);
        setTheme(nextTheme);
    };

    const handleCardKeyDown = (e: React.KeyboardEvent, nextTheme: Theme) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelect(nextTheme);
        }
    };

    const selectedInfo = getThemeInfo(selectedTheme) || THEME_REGISTRY[0];

    return (
        <IonModal
            isOpen={isOpen}
            onDidDismiss={onDismiss}
            className="theme-selection-modal"
            backdropDismiss={false}
        >
            <IonContent>
                <div className="theme-modal-content">
                    <div className="theme-modal-header">
                        <h2 className="theme-modal-title">{t('themeModal.title')}</h2>
                        <p className="theme-modal-subtitle">{t('themeModal.subtitle')}</p>
                    </div>

                    <div className="theme-grid">
                        {THEME_REGISTRY.map((themeInfo) => {
                            const isSelected = selectedTheme === themeInfo.id;
                            const label = t(themeInfo.nameKey);
                            return (
                                <div
                                    key={themeInfo.id}
                                    role="button"
                                    tabIndex={0}
                                    aria-pressed={isSelected}
                                    aria-label={label}
                                    className={`theme-card ${isSelected ? 'selected' : ''}`}
                                    onClick={() => handleSelect(themeInfo.id)}
                                    onKeyDown={(e) => handleCardKeyDown(e, themeInfo.id)}
                                >
                                    <div
                                        className={`theme-preview-box theme-preview-${themeInfo.id}`}
                                        style={{ background: themeInfo.swatches.bg }}
                                    >
                                        <span className="theme-preview-emoji" aria-hidden="true">
                                            {themeInfo.emoji}
                                        </span>
                                        <div
                                            className="preview-primary-circle primary"
                                            style={{ background: themeInfo.swatches.primary }}
                                        />
                                        <div
                                            className="preview-secondary-bar secondary"
                                            style={{ background: themeInfo.swatches.secondary }}
                                        />
                                        <div
                                            className="preview-tertiary-bar tertiary"
                                            style={{ background: themeInfo.swatches.tertiary }}
                                        />
                                    </div>
                                    <p className="theme-name">{label}</p>
                                </div>
                            );
                        })}
                    </div>

                    <div className="theme-modal-footer">
                        <IonButton
                            expand="block"
                            className="select-button"
                            onClick={handleConfirm}
                        >
                            {t('themeModal.continueWith', { theme: t(selectedInfo.nameKey) })}
                            <IonIcon slot="end" icon={checkmarkCircle} />
                        </IonButton>
                    </div>
                </div>
            </IonContent>
        </IonModal>
    );
};

export default ThemeSelectionModal;
