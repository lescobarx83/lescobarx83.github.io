import React, { useState, useEffect, useCallback } from 'react';
import {
  IonContent,
  IonPage,
  IonIcon,
  IonModal,
  IonButton,
  useIonAlert,
} from '@ionic/react';
import { cart, diamond, cash, checkmarkCircle, close } from 'ionicons/icons';
import { useTranslation } from 'react-i18next';
import StudentHeader from '../components/StudentHeader';
import PageTransition from '../components/PageTransition';
import { localDb, subscribeDbHydration } from '../services/localDb';
import './Shop.css';

interface ShopCatalogItem {
  id: number;
  type: 'avatar' | 'frame' | 'booster';
  price: number;
  currency: 'gold' | 'gems';
  icon: string;
}

const SHOP_ITEMS: ShopCatalogItem[] = [
  { id: 1, type: 'avatar', price: 500, currency: 'gold', icon: '🦁' },
  { id: 2, type: 'avatar', price: 800, currency: 'gold', icon: '🐼' },
  { id: 3, type: 'frame', price: 200, currency: 'gems', icon: '🖼️' },
  { id: 4, type: 'booster', price: 100, currency: 'gems', icon: '⚡' },
  { id: 5, type: 'booster', price: 300, currency: 'gold', icon: '❄️' },
  { id: 6, type: 'frame', price: 150, currency: 'gems', icon: '✨' },
];

const Shop: React.FC = () => {
  const { t } = useTranslation();
  const [userBalance, setUserBalance] = useState({ gold: 1250, gems: 350 });
  const [ownedItems, setOwnedItems] = useState<number[]>([1]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedItem, setSelectedItem] = useState<ShopCatalogItem | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [presentAlert] = useIonAlert();

  const loadShopState = useCallback(() => {
    const uid = localDb.getActiveUserId();
    const bridge = (window as any).__arenaiBridge;
    const state = bridge?.getShopState ? bridge.getShopState(uid) : { gold: 1250, gems: 350, ownedIds: [1] };
    setUserBalance({ gold: Number(state.gold ?? 1250), gems: Number(state.gems ?? 350) });
    setOwnedItems(Array.isArray(state.ownedIds) ? state.ownedIds : [1]);
  }, []);

  useEffect(() => {
    loadShopState();
    return subscribeDbHydration(loadShopState);
  }, [loadShopState]);

  const filteredItems =
    selectedCategory === 'all'
      ? SHOP_ITEMS
      : SHOP_ITEMS.filter((item) => item.type === selectedCategory);

  const handlePurchase = () => {
    if (!selectedItem) return;

    const cost = selectedItem.price;
    const currencyKey = selectedItem.currency;

    if (userBalance[currencyKey] >= cost) {
      const nextBalance = {
        ...userBalance,
        [currencyKey]: userBalance[currencyKey] - cost,
      };
      const nextOwned = Array.from(new Set([...ownedItems, selectedItem.id]));
      setUserBalance(nextBalance);
      setOwnedItems(nextOwned);

      const uid = localDb.getActiveUserId();
      const bridge = (window as any).__arenaiBridge;
      if (bridge?.saveShopState) {
        bridge.saveShopState(uid, {
          gold: nextBalance.gold,
          gems: nextBalance.gems,
          ownedIds: nextOwned,
        });
      }

      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        setSelectedItem(null);
      }, 1400);
    } else {
      presentAlert({
        header: t('shop.insufficientFunds'),
        message: t('shop.insufficientMsg', {
          currency: currencyKey === 'gold' ? t('shop.gold') : t('shop.gems'),
        }),
        buttons: ['OK'],
      });
    }
  };

  const getCategoryLabel = (cat: string) => {
    if (cat === 'all') return t('shop.all');
    if (cat === 'avatar') return t('shop.avatars');
    if (cat === 'frame') return t('shop.frames');
    return t('shop.boosters');
  };

  return (
    <IonPage className="shop-page">
      <StudentHeader pageTitle="sidebar.shop" showNotch={false} />

      <IonContent fullscreen className="student-page-content">
        <PageTransition>
          <div className="shop-embedded" style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
            <div
              className="shop-header-embedded"
              style={{
                padding: '12px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'rgba(var(--ion-card-background-rgb, 255, 255, 255), 0.9)',
                backdropFilter: 'blur(10px)',
                borderBottom: '1px solid var(--ion-border-color, rgba(0,0,0,0.08))',
              }}
            >
              <div style={{ fontWeight: '900', fontSize: '20px', color: 'var(--ion-color-primary)' }}>
                {t('shop.title')}
              </div>

              <div className="shop-balance-container">
                <div className="shop-currency-badge curr-gold">
                  <IonIcon icon={cash} className="currency-icon" />
                  <span>{userBalance.gold}</span>
                </div>
                <div className="shop-currency-badge curr-gems">
                  <IonIcon icon={diamond} className="currency-icon" />
                  <span>{userBalance.gems}</span>
                </div>
              </div>
            </div>

            <div className="shop-scroll-area" style={{ flex: 1 }}>
              <div className="shop-categories" style={{ paddingTop: '20px' }}>
                {['all', 'avatar', 'frame', 'booster'].map((cat) => (
                  <button
                    key={cat}
                    className={`shop-cat-btn ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {getCategoryLabel(cat)}
                  </button>
                ))}
              </div>

              <div className="shop-content-container">
                {selectedCategory === 'all' && (
                  <>
                    <div className="section-heading">
                      <IonIcon icon={diamond} /> {t('shop.featured')}
                    </div>
                    <div className="featured-carousel">
                      <div className="featured-card">
                        <IonIcon icon={cash} className="feat-bg-icon" />
                        <div className="feat-content">
                          <div className="feat-tag">{t('shop.offer')}</div>
                          <div className="feat-title">{t('shop.starterPack')}</div>
                          <div className="feat-desc">{t('shop.starterDesc')}</div>
                          <div className="feat-price">
                            <span style={{ color: '#f1c40f' }}>●</span> 200 {t('shop.gems')}
                          </div>
                        </div>
                      </div>
                      <div className="featured-card" style={{ background: 'linear-gradient(135deg, #8e44ad, #3498db)' }}>
                        <div className="feat-content">
                          <div className="feat-tag" style={{ background: '#2ecc71' }}>
                            {t('shop.newTag')}
                          </div>
                          <div className="feat-title">{t('shop.cyberFrame')}</div>
                          <div className="feat-desc">{t('shop.cyberDesc')}</div>
                          <div className="feat-price">
                            <span style={{ color: '#2ecc71' }}>💎</span> 200
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                <div className="section-heading">
                  <IonIcon icon={cart} /> {t('shop.catalog')}
                </div>

                <div className="shop-grid">
                  {filteredItems.map((item) => {
                    const isOwned = ownedItems.includes(item.id);
                    const itemName = t(`shop.items.${item.id}.name`);
                    return (
                      <div
                        key={item.id}
                        className="item-card"
                        onClick={() => !isOwned && setSelectedItem(item)}
                      >
                        <div className="item-visual">{item.icon}</div>
                        <div className="item-info">
                          <div className="item-name">{itemName}</div>
                          <div className="item-type">{getCategoryLabel(item.type)}</div>
                        </div>

                        {isOwned ? (
                          <button className="btn-buy owned" disabled>
                            <IonIcon icon={checkmarkCircle} /> {t('shop.owned')}
                          </button>
                        ) : (
                          <button className="btn-buy can-afford">
                            {item.currency === 'gold' ? (
                              <IonIcon icon={cash} />
                            ) : (
                              <IonIcon icon={diamond} />
                            )}
                            {item.price}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </PageTransition>

        <IonModal isOpen={!!selectedItem} onDidDismiss={() => setSelectedItem(null)}>
          {selectedItem && (
            <div className="purchase-modal-content">
              {showSuccess ? (
                <div className="success-overlay">
                  <IonIcon icon={checkmarkCircle} className="success-checkmark" />
                  <h2 style={{ color: 'var(--ion-text-color)' }}>{t('shop.purchaseSuccess')}</h2>
                </div>
              ) : (
                <>
                  <div style={{ position: 'absolute', top: '20px', right: '20px' }}>
                    <IonIcon icon={close} size="large" onClick={() => setSelectedItem(null)} />
                  </div>

                  <div className="purchase-icon-large">{selectedItem.icon}</div>
                  <div className="purchase-title">{t(`shop.items.${selectedItem.id}.name`)}</div>
                  <p className="purchase-desc">{t(`shop.items.${selectedItem.id}.desc`)}</p>

                  <div
                    className="purchase-price-tag"
                    style={{ color: selectedItem.currency === 'gold' ? '#f1c40f' : '#2ecc71' }}
                  >
                    <IonIcon icon={selectedItem.currency === 'gold' ? cash : diamond} />
                    {selectedItem.price}
                  </div>

                  <IonButton
                    className="btn-confirm-purchase"
                    color={selectedItem.currency === 'gold' ? 'warning' : 'success'}
                    onClick={handlePurchase}
                  >
                    {t('shop.confirmPurchase')}
                  </IonButton>
                </>
              )}
            </div>
          )}
        </IonModal>
      </IonContent>
    </IonPage>
  );
};

export default Shop;
