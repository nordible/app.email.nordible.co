import React from 'react';
import { View, Text, StyleSheet, Pressable, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Bell, ArrowRight, X } from './icons';
import { spacing, radius, typography, type ThemePalette } from '../theme/tokens';
import { useColors } from '../theme/colors';

interface Announcement {
  id: string;
  enabled: boolean;
  title: string;
  message: string;
  linkText: string;
  linkUrl: string;
  badge?: string;
}

const STORAGE_KEY_PREFIX = 'dismissed_announcement_';
const API_URL = (process.env.EXPO_PUBLIC_WEBSITE_URL
  ? `${process.env.EXPO_PUBLIC_WEBSITE_URL.replace(/\/+$/, '')}/api/announcement`
  : 'https://email.nordible.co/api/announcement');

export function AnnouncementBanner(): React.ReactElement | null {
  const c = useColors();
  const styles = React.useMemo(() => makeStyles(c), [c]);
  const insets = useSafeAreaInsets();
  const [announcement, setAnnouncement] = React.useState<Announcement | null>(null);
  const [dismissed, setDismissed] = React.useState(false);

  React.useEffect(() => {
    let mounted = true;

    async function loadAnnouncement() {
      try {
        const res = await fetch(API_URL, {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) return;
        const data: Announcement = await res.json();
        if (!data || !data.enabled || !data.id) return;

        const isDismissed = await AsyncStorage.getItem(`${STORAGE_KEY_PREFIX}${data.id}`);
        if (isDismissed === 'true') return;

        if (mounted) {
          setAnnouncement(data);
        }
      } catch {
        // Offline or connection error, silently ignore
      }
    }

    void loadAnnouncement();
    return () => {
      mounted = false;
    };
  }, []);

  const handleDismiss = React.useCallback(async () => {
    if (!announcement) return;
    setDismissed(true);
    try {
      await AsyncStorage.setItem(`${STORAGE_KEY_PREFIX}${announcement.id}`, 'true');
    } catch {
      // Ignore storage error
    }
  }, [announcement]);

  const handlePressLink = React.useCallback(() => {
    if (!announcement?.linkUrl) return;
    void Linking.openURL(announcement.linkUrl);
  }, [announcement]);

  if (!announcement || dismissed) return null;

  return (
    <View style={[styles.banner, { paddingTop: spacing.xs + insets.top }]}>
      <View style={styles.iconContainer}>
        <Bell size={16} color={c.primaryForeground} />
      </View>

      <View style={styles.content}>
        <View style={styles.headerRow}>
          {announcement.badge ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{announcement.badge}</Text>
            </View>
          ) : null}
          <Text style={styles.title} numberOfLines={1}>
            {announcement.title}
          </Text>
        </View>
        <Text style={styles.message} numberOfLines={2}>
          {announcement.message}
        </Text>
      </View>

      <Pressable
        style={styles.actionButton}
        onPress={handlePressLink}
        accessibilityRole="link"
        accessibilityLabel={announcement.linkText}
      >
        <Text style={styles.actionText}>{announcement.linkText}</Text>
        <ArrowRight size={12} color={c.primaryForeground} />
      </Pressable>

      <Pressable
        style={styles.dismissButton}
        onPress={handleDismiss}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Dismiss announcement"
      >
        <X size={14} color={c.primaryForeground} />
      </Pressable>
    </View>
  );
}

function makeStyles(c: ThemePalette) {
  return StyleSheet.create({
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.sm,
      backgroundColor: c.primary,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: 'rgba(255, 255, 255, 0.2)',
    },
    iconContainer: {
      padding: 4,
      borderRadius: radius.sm,
      backgroundColor: 'rgba(255, 255, 255, 0.15)',
    },
    content: {
      flex: 1,
      minWidth: 0,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    badge: {
      paddingHorizontal: 5,
      paddingVertical: 1,
      borderRadius: radius.xs,
      backgroundColor: 'rgba(255, 255, 255, 0.25)',
    },
    badgeText: {
      ...typography.small,
      fontWeight: '700',
      color: c.primaryForeground,
      textTransform: 'uppercase',
      fontSize: 9,
    },
    title: {
      ...typography.captionMedium,
      color: c.primaryForeground,
      fontWeight: '700',
    },
    message: {
      ...typography.caption,
      color: c.primaryForeground,
      opacity: 0.9,
    },
    actionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: spacing.sm,
      paddingVertical: 4,
      borderRadius: radius.full,
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
    },
    actionText: {
      ...typography.captionMedium,
      fontWeight: '600',
      color: c.primaryForeground,
    },
    dismissButton: {
      padding: 4,
      marginLeft: 2,
    },
  });
}
