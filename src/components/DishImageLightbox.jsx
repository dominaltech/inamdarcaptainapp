import React, { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Full-screen dish photo viewer (no edit or remove controls).
 */
export default function DishImageLightbox({ dish, imageSrc, price, onClose }) {
  useEffect(() => {
    if (!dish || !imageSrc) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dish, imageSrc, onClose]);

  if (!dish || !imageSrc) return null;

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={dish.name}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
        zIndex: 1200,
        background: '#000',
        display: 'flex',
        flexDirection: 'column',
        animation: 'fadeIn 0.15s ease-out',
        touchAction: 'manipulation',
      }}
    >
      {/* Top Overlay Header */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 2,
          padding: 'max(14px, env(safe-area-inset-top, 14px)) 16px 24px 16px',
          background: 'linear-gradient(180deg, rgba(0, 0, 0, 0.85) 0%, rgba(0, 0, 0, 0.45) 65%, transparent 100%)',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <h3 style={{
            fontSize: '18px',
            fontWeight: '900',
            color: '#fff',
            margin: 0,
            lineHeight: 1.2,
            textShadow: '0 1px 4px rgba(0, 0, 0, 0.7)',
          }}>
            {dish.name}
          </h3>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginTop: '4px',
            fontSize: '12px',
            fontWeight: '700',
            color: 'rgba(255, 255, 255, 0.8)',
          }}>
            <span>#{dish.code}</span>
            {dish.category && <span>• {dish.category}</span>}
            {price !== undefined && price !== null && (
              <span style={{ color: '#34d399', fontWeight: '900' }}>• ₹{price}</span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close full-screen photo"
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.16)',
            border: '1px solid rgba(255, 255, 255, 0.28)',
            color: '#fff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            backdropFilter: 'blur(8px)',
          }}
        >
          <X size={20} />
        </button>
      </div>

      {/* Full-Screen Image */}
      <div style={{
        flex: 1,
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}>
        <img
          src={imageSrc}
          alt={dish.name}
          onClick={(e) => e.stopPropagation()}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
          }}
        />
      </div>
    </div>
  );
}
