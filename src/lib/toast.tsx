// In-app banner for realtime notifications and short confirmations.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius } from './theme';

type Toast = { title: string; body?: string; href?: string | null; tone?: 'info' | 'success' | 'error' };
const Ctx = createContext<(t: Toast) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const anim = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();

  const hide = useCallback(() => {
    Animated.timing(anim, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setToast(null));
  }, [anim]);

  const show = useCallback((t: Toast) => {
    if (timer.current) clearTimeout(timer.current);
    setToast(t);
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
    timer.current = setTimeout(hide, 4000);
  }, [anim, hide]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const tone = toast?.tone || 'info';
  const accent = tone === 'error' ? colors.red600 : tone === 'success' ? colors.green500 : colors.gold;

  return (
    <Ctx.Provider value={show}>
      {children}
      {toast && (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.wrap,
            { top: insets.top + 8, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-40, 0] }) }] },
          ]}>
          <Pressable
            style={styles.toast}
            onPress={() => {
              hide();
              if (toast.href) router.push(toast.href as any);
            }}>
            <View style={[styles.bar, { backgroundColor: accent }]} />
            <Ionicons
              name={tone === 'error' ? 'alert-circle' : tone === 'success' ? 'checkmark-circle' : 'notifications'}
              size={22}
              color={accent}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.title} numberOfLines={1}>{toast.title}</Text>
              {!!toast.body && <Text style={styles.body} numberOfLines={2}>{toast.body}</Text>}
            </View>
          </Pressable>
        </Animated.View>
      )}
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, zIndex: 1000 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.navy900,
    borderRadius: radius.md,
    padding: 12,
    paddingLeft: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  bar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  title: { color: colors.white, fontFamily: fonts.semibold, fontSize: 14 },
  body: { color: colors.grey300, fontFamily: fonts.text, fontSize: 13, marginTop: 2 },
});
