import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/tokens';

export type IconName =
  | 'gauge'
  | 'thermometer'
  | 'flame'
  | 'videocam'
  | 'pulse'
  | 'person'
  | 'shield'
  | 'lock'
  | 'unlock'
  | 'car'
  | 'fuel'
  | 'battery'
  | 'tire'
  | 'alert'
  | 'check'
  | 'trash'
  | 'plus'
  | 'minus'
  | 'refresh'
  | 'logout'
  | 'bell'
  | 'mapPin'
  | 'fan'
  | 'clock'
  | 'route'
  | 'leaf';

interface AppIconProps {
  name: IconName;
  size?: number;
  color?: string;
}

const FALLBACK_GLYPHS: Record<IconName, string> = {
  gauge: '◎',
  thermometer: '🌡',
  flame: '🔥',
  videocam: '🎥',
  pulse: '⚡',
  person: '👤',
  shield: '🛡',
  lock: '🔒',
  unlock: '🔓',
  car: '🚘',
  fuel: '⛽',
  battery: '🔋',
  tire: '◉',
  alert: '⚠',
  check: '✓',
  trash: '✕',
  plus: '+',
  minus: '−',
  refresh: '↻',
  logout: '↪',
  bell: '🔔',
  mapPin: '⌖',
  fan: '✺',
  clock: '◷',
  route: '⇢',
  leaf: '❖',
};

function renderWebSvgPaths(name: IconName): React.ReactNode {
  switch (name) {
    case 'gauge':
      return (
        <>
          <path d="m12 14 4-4" />
          <path d="M3.34 19a10 10 0 1 1 17.32 0" />
        </>
      );
    case 'thermometer':
      return (
        <>
          <path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z" />
        </>
      );
    case 'flame':
      return (
        <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
      );
    case 'videocam':
      return (
        <>
          <path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" />
          <rect x="2" y="6" width="14" height="12" rx="2" />
        </>
      );
    case 'pulse':
      return <path d="M22 12h-4l-3 9L9 3l-3 9H2" />;
    case 'person':
      return (
        <>
          <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </>
      );
    case 'shield':
      return <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />;
    case 'lock':
      return (
        <>
          <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </>
      );
    case 'unlock':
      return (
        <>
          <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 9.9-1" />
        </>
      );
    case 'car':
      return (
        <>
          <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
          <circle cx="7" cy="17" r="2" />
          <path d="M9 17h6" />
          <circle cx="17" cy="17" r="2" />
        </>
      );
    case 'fuel':
      return (
        <>
          <line x1="3" x2="15" y1="22" y2="22" />
          <line x1="4" x2="14" y1="9" y2="9" />
          <path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18" />
          <path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2a2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L18 5" />
        </>
      );
    case 'battery':
      return (
        <>
          <rect width="16" height="10" x="2" y="7" rx="2" ry="2" />
          <line x1="22" x2="22" y1="11" y2="13" />
          <line x1="6" x2="6" y1="11" y2="13" />
          <line x1="10" x2="10" y1="11" y2="13" />
        </>
      );
    case 'tire':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="4" />
          <line x1="12" x2="12" y1="3" y2="8" />
          <line x1="12" x2="12" y1="16" y2="21" />
        </>
      );
    case 'alert':
      return (
        <>
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </>
      );
    case 'check':
      return <path d="M20 6 9 17l-5-5" />;
    case 'trash':
      return (
        <>
          <path d="M3 6h18" />
          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
        </>
      );
    case 'plus':
      return (
        <>
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </>
      );
    case 'minus':
      return <path d="M5 12h14" />;
    case 'refresh':
      return (
        <>
          <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
        </>
      );
    case 'logout':
      return (
        <>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" x2="9" y1="12" y2="12" />
        </>
      );
    case 'bell':
      return (
        <>
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </>
      );
    case 'mapPin':
      return (
        <>
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </>
      );
    case 'fan':
      return (
        <>
          <path d="M10.827 16.379a6.082 6.082 0 0 1-8.618-7.002l5.412 1.45a6.082 6.082 0 0 1 7.002-8.618l-1.45 5.412a6.082 6.082 0 0 1 8.618 7.002l-5.412-1.45a6.082 6.082 0 0 1-7.002 8.618l1.45-5.412Z" />
          <circle cx="12" cy="12" r="2" />
        </>
      );
    case 'clock':
      return (
        <>
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </>
      );
    case 'route':
      return (
        <>
          <circle cx="6" cy="19" r="3" />
          <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
          <circle cx="18" cy="5" r="3" />
        </>
      );
    case 'leaf':
      return (
        <>
          <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
          <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
        </>
      );
  }
}

export const AppIcon: React.FC<AppIconProps> = ({
  name,
  size = 20,
  color = colors.textPrimary,
}) => {
  if (Platform.OS === 'web') {
    return (
      <View style={[styles.iconBox, { width: size, height: size }]}>
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {renderWebSvgPaths(name)}
        </svg>
      </View>
    );
  }

  return (
    <View style={[styles.iconBox, { width: size, height: size }]}>
      <Text style={[styles.fallbackText, { fontSize: size * 0.82, color }]}>
        {FALLBACK_GLYPHS[name]}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    includeFontPadding: false,
    textAlign: 'center',
  },
});
