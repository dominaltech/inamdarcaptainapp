import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useCaptain } from '../context/CaptainContext';
import DishImageLightbox from './DishImageLightbox';
import {
  Search,
  X,
  Camera,
  Trash2,
  Cloud,
  CloudOff,
  Loader2,
  RefreshCw,
  Lock,
  ShieldCheck,
  Image as ImageIcon,
} from 'lucide-react';

export default function DishImagesView({ onBackToDine, onRequestOwnerAuth }) {
  const {
    menuItems,
    currentWaiter,
    canManageDishImages,
    dishImages,
    dishImageMeta,
    uploadingDishCodes,
    uploadDishImage,
    removeDishImage,
    syncPendingDishImages,
  } = useCaptain();

  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [photoFilter, setPhotoFilter] = useState('ALL'); // 'ALL' | 'WITH_PHOTO' | 'MISSING'
  const [searchQuery, setSearchQuery] = useState('');
  const [syncNotice, setSyncNotice] = useState(null);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [lightboxDish, setLightboxDish] = useState(null);
  const [confirmRemoveDish, setConfirmRemoveDish] = useState(null);

  const fileInputRef = useRef(null);
  const [uploadTargetCode, setUploadTargetCode] = useState(null);

  useEffect(() => {
    if (!syncNotice) return undefined;
    const timer = setTimeout(() => setSyncNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [syncNotice]);

  const categories = useMemo(() => {
    const catMap = new Map();
    menuItems.forEach(item => {
      if (!catMap.has(item.category)) {
        catMap.set(item.category, {
          name: item.category,
          order: item.category_order || 99,
        });
      }
    });
    return Array.from(catMap.values()).sort((a, b) => a.order - b.order);
  }, [menuItems]);

  const { withPhotoCount, missingPhotoCount, pendingSyncCount } = useMemo(() => {
    let withCount = 0;
    let pending = 0;
    menuItems.forEach(dish => {
      const key = String(dish.code);
      if (dishImages[key]) {
        withCount += 1;
        if (dishImageMeta?.[key]?.synced === false) {
          pending += 1;
        }
      }
    });
    return {
      withPhotoCount: withCount,
      missingPhotoCount: Math.max(0, menuItems.length - withCount),
      pendingSyncCount: pending,
    };
  }, [menuItems, dishImages, dishImageMeta]);

  const filteredMenu = useMemo(() => {
    let list = [...menuItems];

    if (selectedCategory !== 'ALL') {
      list = list.filter(m => m.category === selectedCategory);
    }

    if (photoFilter === 'WITH_PHOTO') {
      list = list.filter(m => Boolean(dishImages[String(m.code)]));
    } else if (photoFilter === 'MISSING') {
      list = list.filter(m => !dishImages[String(m.code)]);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(m =>
        m.name.toLowerCase().includes(q) ||
        m.code.toString().toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => {
      if (a.category_order !== b.category_order) {
        return a.category_order - b.category_order;
      }
      return Number(a.code) - Number(b.code);
    });
  }, [menuItems, selectedCategory, photoFilter, searchQuery, dishImages]);

  if (!canManageDishImages) {
    return (
      <div style={{
        flex: 1,
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        boxSizing: 'border-box',
      }}>
        <div className="glass-panel" style={{
          width: '100%',
          maxWidth: '360px',
          padding: '24px 20px',
          borderRadius: '18px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '12px',
          border: '1px solid var(--border-bright)',
        }}>
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            background: 'rgba(245, 158, 11, 0.14)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            color: '#f59e0b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Lock size={26} />
          </div>

          <div>
            <h3 style={{ fontSize: '17px', fontWeight: '900', color: 'var(--text-main)', margin: 0 }}>
              Owner & Manager Only
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px', lineHeight: 1.45 }}>
              Only Owner or Manager profiles can upload, change, or remove dish photos.
            </p>
          </div>

          <div style={{
            fontSize: '11px',
            fontWeight: '700',
            color: 'var(--text-dim)',
            background: 'var(--btn-ghost-bg)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '8px',
            padding: '6px 12px',
          }}>
            Signed in as: <strong style={{ color: 'var(--text-main)' }}>{currentWaiter?.name || 'Waiter'}</strong> ({currentWaiter?.role || 'WAITER'})
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', marginTop: '4px' }}>
            <button
              type="button"
              onClick={onRequestOwnerAuth}
              className="btn btn-primary"
              style={{ width: '100%', height: '42px', fontSize: '13px', fontWeight: '800' }}
            >
              <ShieldCheck size={16} />
              <span>Unlock as Owner / Manager</span>
            </button>
            <button
              type="button"
              onClick={onBackToDine}
              className="btn btn-ghost"
              style={{ width: '100%', height: '38px', fontSize: '12px', fontWeight: '700' }}
            >
              Back to Dine
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleTriggerUpload = (dishCode) => {
    setUploadTargetCode(dishCode);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (file && uploadTargetCode) {
      const targetCode = uploadTargetCode;
      const res = await uploadDishImage(targetCode, file);
      if (res?.synced) {
        setSyncNotice({ type: 'success', text: `Photo #${targetCode} uploaded to Supabase & cached locally.` });
      } else if (res?.localSaved) {
        setSyncNotice({ type: 'warning', text: `Saved locally (${res?.error || 'Supabase sync pending'}).` });
      } else {
        setSyncNotice({ type: 'error', text: res?.error || 'Failed to upload dish photo.' });
      }
    }
  };

  const handleConfirmRemove = async () => {
    if (!confirmRemoveDish) return;
    const targetCode = confirmRemoveDish.code;
    setConfirmRemoveDish(null);
    const res = await removeDishImage(targetCode);
    if (res && res.ok === false) {
      setSyncNotice({ type: 'warning', text: `Photo #${targetCode} removed locally (${res.error || 'Supabase delete failed'}).` });
    } else {
      setSyncNotice({ type: 'success', text: `Photo #${targetCode} removed from Supabase & all devices.` });
    }
  };

  const handleSyncAllPending = async () => {
    if (isSyncingAll) return;
    setIsSyncingAll(true);
    try {
      const res = await syncPendingDishImages();
      if (res.syncedCount > 0 && res.failedCount === 0) {
        setSyncNotice({ type: 'success', text: `Synced ${res.syncedCount} photo(s) to Supabase.` });
      } else if (res.failedCount > 0) {
        setSyncNotice({ type: 'warning', text: res.lastError || `Synced ${res.syncedCount}, failed ${res.failedCount}.` });
      } else {
        setSyncNotice({ type: 'success', text: 'All dish photos are synced.' });
      }
    } finally {
      setIsSyncingAll(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative', overflow: 'hidden' }}>
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />

      {/* Top Sticky Search & Filters */}
      <div style={{
        padding: '10px 12px',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-subtle)',
        flexShrink: 0,
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          marginBottom: '8px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <div style={{
              width: '28px',
              height: '28px',
              borderRadius: '8px',
              background: 'rgba(59, 130, 246, 0.16)',
              color: '#3b82f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <ImageIcon size={15} />
            </div>
            <div>
              <h2 style={{ fontSize: '14px', fontWeight: '900', color: 'var(--text-main)', margin: 0 }}>
                Item Photos
              </h2>
              <p style={{ fontSize: '10px', color: 'var(--text-dim)', margin: 0 }}>
                {withPhotoCount} uploaded • {missingPhotoCount} missing
              </p>
            </div>
          </div>

          {/* Photo status filter pills */}
          <div style={{
            display: 'flex',
            background: 'var(--btn-ghost-bg)',
            padding: '2px',
            borderRadius: '8px',
            border: '1px solid var(--border-subtle)',
          }}>
            {[
              { id: 'ALL', label: 'All' },
              { id: 'WITH_PHOTO', label: `Uploaded (${withPhotoCount})` },
              { id: 'MISSING', label: 'No Photo' },
            ].map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPhotoFilter(opt.id)}
                style={{
                  padding: '4px 7px',
                  borderRadius: '6px',
                  border: 'none',
                  background: photoFilter === opt.id ? '#2563eb' : 'transparent',
                  color: photoFilter === opt.id ? '#fff' : 'var(--text-muted)',
                  fontSize: '10px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search Input */}
        <div style={{ position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
          <input
            type="text"
            placeholder="Search dish name or code..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              height: '38px',
              borderRadius: '10px',
              background: 'var(--btn-ghost-bg)',
              border: '1px solid var(--border-bright)',
              paddingLeft: '34px',
              paddingRight: searchQuery ? '34px' : '12px',
              color: 'var(--text-main)',
              fontSize: '13px',
              fontWeight: '500',
              boxSizing: 'border-box',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
              }}
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Horizontal Swipeable Category Chips */}
        <div style={{
          display: 'flex',
          gap: '5px',
          overflowX: 'auto',
          paddingTop: '8px',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}>
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            style={{
              padding: '5px 10px',
              borderRadius: '8px',
              border: selectedCategory === 'ALL' ? '1.5px solid #3b82f6' : '1px solid var(--border-subtle)',
              background: selectedCategory === 'ALL' ? 'rgba(59, 130, 246, 0.25)' : 'var(--btn-ghost-bg)',
              color: selectedCategory === 'ALL' ? '#2563eb' : 'var(--text-muted)',
              fontSize: '11px',
              fontWeight: '700',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            All ({menuItems.length})
          </button>

          {categories.map(cat => (
            <button
              key={cat.name}
              type="button"
              onClick={() => setSelectedCategory(cat.name)}
              style={{
                padding: '5px 10px',
                borderRadius: '8px',
                border: selectedCategory === cat.name ? '1.5px solid #3b82f6' : '1px solid var(--border-subtle)',
                background: selectedCategory === cat.name ? 'rgba(59, 130, 246, 0.25)' : 'var(--btn-ghost-bg)',
                color: selectedCategory === cat.name ? '#2563eb' : 'var(--text-muted)',
                fontSize: '11px',
                fontWeight: '700',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <span>{cat.order}. {cat.name}</span>
            </button>
          ))}
        </div>

        {pendingSyncCount > 0 && (
          <div style={{
            marginTop: '8px',
            padding: '6px 10px',
            borderRadius: '8px',
            background: 'rgba(245, 158, 11, 0.12)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: '700', color: '#f59e0b' }}>
              <CloudOff size={13} />
              <span>{pendingSyncCount} local photo{pendingSyncCount > 1 ? 's' : ''} pending upload</span>
            </div>
            <button
              type="button"
              onClick={handleSyncAllPending}
              disabled={isSyncingAll}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                border: 'none',
                background: '#f59e0b',
                color: '#000',
                fontSize: '11px',
                fontWeight: '800',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                flexShrink: 0,
              }}
            >
              <RefreshCw size={11} className={isSyncingAll ? 'spin' : ''} />
              <span>{isSyncingAll ? 'Syncing...' : 'Sync Now'}</span>
            </button>
          </div>
        )}

        {syncNotice && (
          <div style={{
            marginTop: '8px',
            padding: '6px 10px',
            borderRadius: '8px',
            background: syncNotice.type === 'success'
              ? 'rgba(16, 185, 129, 0.14)'
              : syncNotice.type === 'warning'
                ? 'rgba(245, 158, 11, 0.14)'
                : 'rgba(239, 68, 68, 0.14)',
            border: `1px solid ${syncNotice.type === 'success'
              ? 'rgba(16, 185, 129, 0.35)'
              : syncNotice.type === 'warning'
                ? 'rgba(245, 158, 11, 0.35)'
                : 'rgba(239, 68, 68, 0.35)'}`,
            color: syncNotice.type === 'success'
              ? '#10b981'
              : syncNotice.type === 'warning'
                ? '#f59e0b'
                : '#ef4444',
            fontSize: '11px',
            fontWeight: '700',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}>
            <span>{syncNotice.text}</span>
            <button
              type="button"
              onClick={() => setSyncNotice(null)}
              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}
            >
              <X size={13} />
            </button>
          </div>
        )}
      </div>

      {/* Scrollable Dish Photo List */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
        padding: '10px 12px 24px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}>
        {filteredMenu.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
            <ImageIcon size={34} style={{ opacity: 0.3, marginBottom: '8px' }} />
            <p style={{ margin: 0 }}>No dishes match your filter.</p>
          </div>
        ) : (
          filteredMenu.map(dish => {
            const dishKey = String(dish.code);
            const dishImg = dishImages[dishKey];
            const isDishUploading = Boolean(uploadingDishCodes[dishKey]);
            const isDishSynced = Boolean(dishImageMeta?.[dishKey]?.synced);
            const displayPrice = dish.hall_rate || dish.ac_rate;

            return (
              <div
                key={dish.code}
                className="glass-panel"
                style={{
                  padding: '10px 12px',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  border: dishImg ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid var(--border-subtle)',
                  background: 'var(--bg-card)',
                }}
              >
                {/* Left: Thumbnail (Full Screen on Tap) or Empty Upload Box */}
                {dishImg ? (
                  <div
                    onClick={() => setLightboxDish(dish)}
                    style={{
                      width: '58px',
                      height: '58px',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      position: 'relative',
                      cursor: 'pointer',
                      flexShrink: 0,
                      border: '1.5px solid var(--border-bright)',
                      boxShadow: '0 2px 6px rgba(0, 0, 0, 0.14)',
                    }}
                    title="Tap to view full screen"
                  >
                    <img
                      src={dishImg}
                      alt={dish.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    {isDishUploading && (
                      <div style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'rgba(0, 0, 0, 0.55)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        <Loader2 size={18} color="#fff" className="spin" />
                      </div>
                    )}
                    {!isDishUploading && !isDishSynced && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '3px',
                          right: '3px',
                          width: '9px',
                          height: '9px',
                          borderRadius: '50%',
                          background: '#f59e0b',
                          border: '1.5px solid #000',
                        }}
                        title="Local only - pending Supabase sync"
                      />
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleTriggerUpload(dish.code)}
                    disabled={isDishUploading}
                    style={{
                      width: '58px',
                      height: '58px',
                      borderRadius: '10px',
                      border: '1.5px dashed var(--border-bright)',
                      background: 'var(--btn-ghost-bg)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '2px',
                      color: 'var(--text-dim)',
                      cursor: 'pointer',
                      flexShrink: 0,
                      padding: 0,
                    }}
                    title="Upload photo for this dish"
                  >
                    {isDishUploading ? <Loader2 size={16} className="spin" /> : <Camera size={16} />}
                    <span style={{ fontSize: '8.5px', fontWeight: '800' }}>{isDishUploading ? 'Sync...' : '+ Photo'}</span>
                  </button>
                )}

                {/* Middle: Dish Code, Sync Status, Name, Category */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap', marginBottom: '2px' }}>
                    <span style={{
                      fontSize: '10px',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: '700',
                      color: 'var(--text-dim)',
                      padding: '1px 5px',
                      background: 'var(--btn-ghost-bg)',
                      borderRadius: '4px',
                    }}>
                      #{dish.code}
                    </span>
                    {dishImg && (
                      isDishUploading ? (
                        <span style={{ fontSize: '9px', fontWeight: '800', color: '#3b82f6' }}>Syncing...</span>
                      ) : isDishSynced ? (
                        <span style={{ fontSize: '9px', fontWeight: '800', color: '#10b981', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                          <Cloud size={10} /> Synced
                        </span>
                      ) : (
                        <span style={{ fontSize: '9px', fontWeight: '800', color: '#f59e0b', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                          <CloudOff size={10} /> Local
                        </span>
                      )
                    )}
                  </div>

                  <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-main)', lineHeight: 1.25 }}>
                    {dish.name}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px', fontSize: '10.5px', color: 'var(--text-dim)' }}>
                    <span style={{ color: '#10b981', fontWeight: '800' }}>₹{displayPrice}</span>
                    <span>• {dish.category}</span>
                  </div>
                </div>

                {/* Right: Upload / Change / Remove Actions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', flexShrink: 0 }}>
                  {dishImg ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleTriggerUpload(dish.code)}
                        disabled={isDishUploading}
                        className="btn btn-primary"
                        style={{
                          height: '30px',
                          minHeight: '30px',
                          padding: '0 10px',
                          borderRadius: '8px',
                          fontSize: '11px',
                          fontWeight: '800',
                        }}
                      >
                        <Camera size={12} />
                        <span>Change</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveDish(dish)}
                        disabled={isDishUploading}
                        className="btn btn-ghost"
                        style={{
                          height: '30px',
                          minHeight: '30px',
                          padding: '0 10px',
                          borderRadius: '8px',
                          fontSize: '11px',
                          fontWeight: '800',
                          color: '#ef4444',
                          borderColor: 'rgba(239, 68, 68, 0.3)',
                        }}
                      >
                        <Trash2 size={12} />
                        <span>Remove</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleTriggerUpload(dish.code)}
                      disabled={isDishUploading}
                      className="btn btn-primary"
                      style={{
                        height: '34px',
                        minHeight: '34px',
                        padding: '0 12px',
                        borderRadius: '9px',
                        fontSize: '11.5px',
                        fontWeight: '800',
                      }}
                    >
                      {isDishUploading ? <Loader2 size={13} className="spin" /> : <Camera size={13} />}
                      <span>{isDishUploading ? 'Uploading' : 'Upload'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Confirm Remove Photo Modal */}
      {confirmRemoveDish && (
        <div className="modal-overlay" onClick={() => setConfirmRemoveDish(null)} style={{ alignItems: 'center', padding: '16px' }}>
          <div className="glass-panel" onClick={e => e.stopPropagation()} style={{
            width: '100%',
            maxWidth: '340px',
            borderRadius: '16px',
            padding: '18px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-bright)',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'rgba(239, 68, 68, 0.14)',
                color: '#ef4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Trash2 size={18} />
              </div>
              <div>
                <h4 style={{ fontSize: '15px', fontWeight: '900', color: 'var(--text-main)', margin: 0 }}>
                  Remove Dish Photo?
                </h4>
                <p style={{ fontSize: '11px', color: 'var(--text-dim)', margin: '2px 0 0 0' }}>
                  #{confirmRemoveDish.code} • {confirmRemoveDish.name}
                </p>
              </div>
            </div>

            <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0, lineHeight: 1.45 }}>
              This will delete the photo from Supabase and remove it from all Captain devices.
            </p>

            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => setConfirmRemoveDish(null)}
                className="btn btn-ghost"
                style={{ flex: 1, height: '38px', fontSize: '12px', fontWeight: '800' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRemove}
                className="btn btn-danger"
                style={{ flex: 1, height: '38px', fontSize: '12px', fontWeight: '800' }}
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Lightbox Preview */}
      <DishImageLightbox
        dish={lightboxDish}
        imageSrc={lightboxDish ? dishImages[String(lightboxDish.code)] : null}
        price={lightboxDish ? (lightboxDish.hall_rate || lightboxDish.ac_rate) : undefined}
        onClose={() => setLightboxDish(null)}
      />
    </div>
  );
}
