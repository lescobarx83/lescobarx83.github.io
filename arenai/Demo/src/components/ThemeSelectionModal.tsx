import React, { useState } from 'react';
import {
    IonModal,
    IonContent,
    IonButton,
    IonIcon
} from '@ionic/react';
import { checkmarkCircle } from 'ionicons/icons';
import { useTranslation } from 'react-i18next';
import { useTheme, Theme } from '../context/ThemeContext';
import './ThemeSelectionModal.css';

interface ThemeSelectionModalProps {
    isOpen: boolean;
    onDismiss: () => void;
    onThemeSelected: (theme: Theme) => void;
}

const ThemeSelectionModal: React.FC<ThemeSelectionModalProps> = ({
    isOpen,
    onThemeSelected
}) => {
    const { t } = useTranslation();
    const { theme, availableThemes, setTheme } = useTheme();
    const [selectedTheme, setSelectedTheme] = useState<Theme>(theme);

    const handleConfirm = () => {
        setTheme(selectedTheme);
        onThemeSelected(selectedTheme);
    };

    const handleSelect = (theme: Theme) => {
        setSelectedTheme(theme);
        setTheme(theme);
    };

    const formatThemeLabel = (name: string) => {
        if (name === 'original') return 'Original';
        if (name === 'original-alter') return 'Dark (Obsidian)';
        return name.charAt(0).toUpperCase() + name.slice(1);
    };

    return (
        <IonModal
            isOpen={isOpen}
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
                        {availableThemes.map((themeName) => (
                            <div
                                key={themeName}
                                className={`theme-card ${selectedTheme === themeName ? 'selected' : ''}`}
                                onClick={() => handleSelect(themeName)}
                            >
                                <div className={`theme-preview-box theme-preview-${themeName}`}>
                                    <div className="preview-primary-circle primary"></div>
                                    <div className="preview-secondary-bar secondary"></div>
                                    <div className="preview-tertiary-bar tertiary"></div>
                                </div>
                                <p className="theme-name">
                                    {formatThemeLabel(themeName)}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="theme-modal-footer">
                        <IonButton
                            expand="block"
                            className="select-button"
                            onClick={handleConfirm}
                        >
                            {t('themeModal.continueWith', { theme: formatThemeLabel(selectedTheme) })}
                            <IonIcon slot="end" icon={checkmarkCircle} />
                        </IonButton>
                    </div>
                </div>
            </IonContent>
        </IonModal>
    );
};

export default ThemeSelectionModal;
