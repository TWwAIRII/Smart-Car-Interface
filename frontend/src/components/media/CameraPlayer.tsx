import React, { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, touchTargets, typography } from '../../theme/tokens';
import { AppIcon } from '../common/AppIcon';

export type CameraMode = 'front' | 'rear';

interface CameraPlayerProps {
  mode: CameraMode;
  streamUrl: string;
  liveSpeedKmh: number;
  isWsLive: boolean;
}

function toWebmUrl(mp4Url: string): string {
  return mp4Url.replace(/\.mp4(\?.*)?$/i, '.webm$1');
}

export const CameraPlayer: React.FC<CameraPlayerProps> = ({
  mode,
  streamUrl,
  liveSpeedKmh,
  isWsLive,
}) => {
  const [hasError, setHasError] = useState<boolean>(false);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const mp4Src = `${streamUrl}${streamUrl.includes('?') ? '&' : '?'}v=${reloadKey}`;
  const webmSrc = toWebmUrl(mp4Src);

  useEffect(() => {
    setHasError(false);
    setErrorDetail(null);
  }, [streamUrl, mode, reloadKey]);

  // Stabilne uruchomienie odtwarzania wyłącznie przy zmianie kamery / URL (bez resetu przy pakietach WebSocket)
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = videoRef.current;
    if (!el) return;

    el.defaultMuted = true;
    el.muted = true;
    el.load();
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Jeśli przeglądarka wymaga interakcji, pozostawiamy widoczne kontrolki
      });
    }
  }, [mp4Src, mode]);

  const hudLabel = mode === 'front' ? 'REC ● FRONT CAM' : 'REC ● REAR CAM';

  return (
    <View style={styles.viewportCard}>
      <View style={styles.videoFrame}>
        {Platform.OS === 'web' && !hasError ? (
          React.createElement(
            'video',
            {
              key: `${mode}-${reloadKey}`,
              ref: videoRef,
              autoPlay: true,
              loop: true,
              muted: true,
              playsInline: true,
              preload: 'auto',
              crossOrigin: 'anonymous',
              onCanPlay: () => {
                const el = videoRef.current;
                if (el && el.paused) {
                  el.muted = true;
                  const p = el.play();
                  if (p && typeof p.catch === 'function') {
                    p.catch(() => {});
                  }
                }
              },
              onEnded: () => {
                const el = videoRef.current;
                if (el) {
                  el.currentTime = 0;
                  const p = el.play();
                  if (p && typeof p.catch === 'function') {
                    p.catch(() => {});
                  }
                }
              },
              style: {
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                backgroundColor: colors.bgPrimary,
              },
            },
            React.createElement('source', {
              src: webmSrc,
              type: 'video/webm',
            }),
            React.createElement('source', {
              src: mp4Src,
              type: 'video/mp4',
              onError: () => {
                setErrorDetail('Brak odpowiedzi strumienia wideo z serwera /media.');
                setHasError(true);
              },
            })
          )
        ) : (
          <View style={styles.fallbackBox}>
            <AppIcon
              name="videocam"
              size={34}
              color={hasError ? colors.statusWarning : colors.accentPrimary}
            />
            <Text style={styles.fallbackTitle}>
              {Platform.OS === 'web'
                ? 'Strumień wideo niedostępny'
                : `Strumień MP4 (${mode === 'front' ? 'Przód' : 'Tył'})`}
            </Text>
            <Text style={styles.fallbackUrl} numberOfLines={2}>
              {errorDetail || streamUrl}
            </Text>

            {Platform.OS === 'web' ? (
              <Pressable
                onPress={() => {
                  setHasError(false);
                  setErrorDetail(null);
                  setReloadKey((k) => k + 1);
                }}
                accessibilityRole="button"
                style={styles.streamActionBtn}
              >
                <AppIcon name="refresh" size={16} color={colors.textOnAccent} />
                <Text style={styles.streamActionText}>Przeładuj kamerę</Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => void Linking.openURL(streamUrl)}
                accessibilityRole="button"
                style={styles.streamActionBtn}
              >
                <AppIcon name="videocam" size={16} color={colors.textOnAccent} />
                <Text style={styles.streamActionText}>Otwórz strumień MP4</Text>
              </Pressable>
            )}
          </View>
        )}

        {/* Nakładka HUD w górnych narożnikach obrazu wideo */}
        <View style={styles.hudTopOverlay} pointerEvents="none">
          <View style={styles.hudPill}>
            <Text style={styles.recText}>{hudLabel}</Text>
          </View>

          <View style={styles.hudPill}>
            <Text
              style={[
                styles.speedHudText,
                typography.tabularNums,
                { color: isWsLive ? colors.accentSoft : colors.textSecondary },
              ]}
            >
              {Math.round(liveSpeedKmh)} km/h
            </Text>
          </View>
        </View>

        {/* Linie pomocnicze parkowania dla kamery cofania */}
        {mode === 'rear' && !hasError ? (
          <View style={styles.parkingGuidesOverlay} pointerEvents="none">
            <View style={[styles.guideBar, { borderColor: colors.accentPrimary, width: '48%' }]} />
            <View style={[styles.guideBar, { borderColor: colors.statusWarning, width: '62%' }]} />
            <View style={[styles.guideBar, { borderColor: colors.statusDanger, width: '76%' }]} />
          </View>
        ) : null}
      </View>

      <View style={styles.footerBar}>
        <Text style={styles.footerMeta} numberOfLines={1}>
          Źródło: {streamUrl}
        </Text>
        <Text style={styles.codecTag}>VP9 WEBM / H.264 MP4</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  viewportCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    overflow: 'hidden',
  },
  videoFrame: {
    position: 'relative',
    width: '100%',
    height: 250,
    backgroundColor: colors.bgPrimary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fallbackBox: {
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  fallbackTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    textAlign: 'center',
  },
  fallbackUrl: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  streamActionBtn: {
    minHeight: touchTargets.min,
    paddingHorizontal: spacing.md,
    borderRadius: radii.control,
    backgroundColor: colors.accentPrimary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  streamActionText: {
    color: colors.textOnAccent,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  hudTopOverlay: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hudPill: {
    backgroundColor: colors.hudBackdrop,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderAccent,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
  },
  recText: {
    color: colors.statusDanger,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.6,
  },
  speedHudText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.4,
  },
  parkingGuidesOverlay: {
    position: 'absolute',
    bottom: spacing.md,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: spacing.sm,
  },
  guideBar: {
    height: 10,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    opacity: 0.72,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    gap: spacing.sm,
  },
  footerMeta: {
    flex: 1,
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
  },
  codecTag: {
    color: colors.accentSoft,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.5,
  },
});
