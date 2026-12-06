import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';

const LOGO = 150;

/**
 * Logo animation shown each time the app opens. It sits over the app, takes over from the native splash
 * (same green), plays the intro, then fades out once the app is `ready` (auth restored).
 */
export function AnimatedSplash({ ready }: { ready: boolean }) {
  const [introDone, setIntroDone] = useState(false);
  const [gone, setGone] = useState(false);

  const logoScale = useState(() => new Animated.Value(0.4))[0];
  const logoOpacity = useState(() => new Animated.Value(0))[0];
  const logoTurn = useState(() => new Animated.Value(0))[0];
  const ring = useState(() => new Animated.Value(0))[0];
  const text = useState(() => new Animated.Value(0))[0];
  const overlay = useState(() => new Animated.Value(1))[0];

  const started = useRef(false);

  const start = () => {
    if (started.current) return;
    started.current = true;
    SplashScreen.hideAsync().catch(() => {});
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.spring(logoScale, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }),
        Animated.timing(logoTurn, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(ring, { toValue: 1, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(text, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
      Animated.delay(350),
    ]).start(() => setIntroDone(true));
  };

  useEffect(() => {
    if (!introDone || !ready) return;
    Animated.timing(overlay, { toValue: 0, duration: 400, useNativeDriver: true }).start(() => setGone(true));
  }, [introDone, ready, overlay]);

  if (gone) return null;

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.root, { opacity: overlay }]}
      onLayout={start}
      pointerEvents={introDone && ready ? 'none' : 'auto'}
      accessibilityLabel="Chopanekda Jain Samaj Cricket">
      <View style={styles.logoWrap}>
        <Animated.View
          style={[
            styles.ring,
            {
              opacity: ring.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.8, 0] }),
              transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.7] }) }],
            },
          ]}
        />
        <Animated.View
          style={{
            opacity: logoOpacity,
            transform: [
              { scale: logoScale },
              { rotate: logoTurn.interpolate({ inputRange: [0, 1], outputRange: ['-90deg', '0deg'] }) },
            ],
          }}>
          <Image source={require('../../assets/images/logo.png')} style={styles.logo} contentFit="contain" />
        </Animated.View>
      </View>
      <Animated.View
        style={{
          opacity: text,
          transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
          alignItems: 'center',
        }}>
        <Text style={styles.title}>CJS CRICKET</Text>
        <Text style={styles.subtitle}>Chopanekda Jain Samaj</Text>
      </Animated.View>
      <Animated.View style={[styles.credit, { opacity: text }]}>
        <Text style={styles.creditSmall}>Provided by</Text>
        <Text style={styles.creditName}>Wavenovatech</Text>
        <Text style={styles.creditUrl}>wavenovatech.com</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.navy900, alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  logoWrap: { width: LOGO, height: LOGO, alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  ring: {
    position: 'absolute',
    width: LOGO,
    height: LOGO,
    borderRadius: LOGO / 2,
    borderWidth: 3,
    borderColor: colors.gold,
  },
  logo: { width: LOGO, height: LOGO },
  title: { fontFamily: fonts.display, fontSize: 36, letterSpacing: 2, color: colors.white },
  subtitle: { fontFamily: fonts.medium, fontSize: 14, letterSpacing: 0.5, color: colors.gold, marginTop: 4 },
  credit: { position: 'absolute', bottom: 48, alignItems: 'center' },
  creditSmall: { fontFamily: fonts.text, fontSize: 11, letterSpacing: 1, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' },
  creditName: { fontFamily: fonts.bold, fontSize: 16, color: colors.white, marginTop: 2 },
  creditUrl: { fontFamily: fonts.text, fontSize: 11, color: colors.gold, marginTop: 1 },
});
