import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  Image,
  ImageBackground,
  Pressable,
  Switch,
  Dimensions,
  StatusBar,
  Animated,
  Easing,
  Share,
  ScrollView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BG              = require('../assets/background_gra.png');
const BG_MAIN_SCREEN  = require('../assets/main_screen_background.png');
const BTN_BACK        = require('../assets/btn_back_triangle.png');

const { width: W, height: H } = Dimensions.get('window');
const IS_SMALL  = W < 360 || H < 720;
const IS_XSMALL = W < 330 || H < 660;

const PAD = 16;
const STORAGE_NOTIFS = '@settings_notifications';

export default function SettingsScreen({ navigation }: { navigation: any }) {
  const [notifs, setNotifs] = useState(true);
  const [aboutOpen, setAboutOpen] = useState(false);

  const fade = useRef(new Animated.Value(0)).current;
  const headY = useRef(new Animated.Value(10)).current;

  const sheetFade = useRef(new Animated.Value(0)).current;
  const sheetY = useRef(new Animated.Value(30)).current;

  const rowsAnim = useMemo(
    () => [new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)],
    []
  );

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fade,  { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(headY, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
      Animated.stagger(
        90,
        rowsAnim.map(a => Animated.timing(a, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }))
      ),
    ]).start();
  }, [fade, headY, rowsAnim]);

  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem(STORAGE_NOTIFS);
      if (saved !== null) setNotifs(saved === '1');
    })();
  }, []);

  const toggleNotifs = async (v: boolean) => {
    setNotifs(v);
    await AsyncStorage.setItem(STORAGE_NOTIFS, v ? '1' : '0');
  };

  const openAbout = () => {
    setAboutOpen(true);
    sheetFade.setValue(0);
    sheetY.setValue(30);
    Animated.parallel([
      Animated.timing(sheetFade, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(sheetY,    { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  };

  const closeAbout = () => {
    Animated.parallel([
      Animated.timing(sheetFade, { toValue: 0, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(sheetY,    { toValue: 30, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(() => setAboutOpen(false));
  };

  const shareApp = async () => {
    try {
      await Share.share({
        message: 'Try Math Rocket Journey Game! 🚀 iOS/Android: https://example.com/app',
      });
    } catch {}
  };

  const AnimatedRow = ({
    title,
    index,
    right,
    onPress,
  }: {
    title: string;
    index: number;
    right?: React.ReactNode;
    onPress?: () => void;
  }) => {
    const a = rowsAnim[index];
    return (
      <Animated.View style={{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange:[0,1], outputRange:[12,0] }) }] }}>
        <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.9 }]}>
          <Text style={styles.label}>{title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>{right}</View>
        </Pressable>
      </Animated.View>
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <ImageBackground source={BG} resizeMode="cover" style={StyleSheet.absoluteFillObject} />

      <SafeAreaView style={[styles.safe, Platform.OS === 'android' && { paddingTop: 60 }]}>
        <Animated.View style={{ transform: [{ translateY: headY }], opacity: fade }}>
          <View style={styles.header}>
            <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={{ paddingLeft: 10 }}>
              <Image source={BTN_BACK} style={{ width: 32, height: 42, resizeMode: 'contain' }} />
            </Pressable>
            <Text style={styles.title}>SETTINGS</Text>
            <View style={{ width: 42 }} />
          </View>
        </Animated.View>

        <View style={styles.list}>
          <AnimatedRow title="About the App"   index={0} onPress={openAbout} />
          <AnimatedRow title="Notifications"   index={1} right={<Switch value={notifs} onValueChange={toggleNotifs} />} />
          <AnimatedRow title="Share the app"   index={2} onPress={shareApp} />
        </View>
      </SafeAreaView>

      {aboutOpen && (
        <Animated.View style={[styles.sheetWrap, { opacity: sheetFade }]}>
          <Animated.View style={[styles.sheetCard, { transform: [{ translateY: sheetY }] }]}>
            <ImageBackground
              source={BG_MAIN_SCREEN}
              resizeMode="cover"
              style={StyleSheet.absoluteFillObject}
              imageStyle={{ borderTopLeftRadius: 18, borderTopRightRadius: 18 }}
            />
            <View style={styles.sheetInner}>
              <View style={styles.sheetHeader}>
                <Pressable onPress={closeAbout} hitSlop={8}>
                  <Image source={BTN_BACK} style={{ width: 28, height: 36, resizeMode: 'contain' }} />
                </Pressable>
                <Text style={styles.sheetTitle}>ABOUT THE APP</Text>
                <View style={{ width: 36 }} />
              </View>

              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 18 }}
                showsVerticalScrollIndicator={false}
              >
                <Text style={styles.sheetText}>
                  Blast off into a galaxy where numbers power every launch! 🚀 Solve quick, punchy math and logic missions to
                  light up the star map, then jump into Speed Game to steer your rocket to the right planet before the timer
                  burns out. ⏱✨{'\n\n'}
                  Drop in daily to collect gentle hints that guide—never spoil—your next move. Difficulty rises smoothly, with
                  crisp step-by-step explanations after each mission. 📝✨{'\n\n'}
                  Aim true and ignite! 🌟🔥
                </Text>
              </ScrollView>
            </View>
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
}

const CARD_H = IS_XSMALL ? 50 : IS_SMALL ? 54 : 56;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#030F29' },
  safe: { flex: 1, paddingHorizontal: PAD },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: IS_XSMALL ? 2 : 6,
    marginBottom: IS_SMALL ? 6 : 8,
  },
  title: {
    color: '#FFD761',
    fontSize: IS_XSMALL ? 18 : IS_SMALL ? 20 : 22,
    fontWeight: '800',
    letterSpacing: 0.6,
    textAlign: 'center',
  },
  list: { gap: IS_XSMALL ? 8 : 12, marginTop: IS_SMALL ? 6 : 8 },

  row: {
    height: CARD_H,
    borderRadius: 12,
    backgroundColor: '#0C1C3A',
    paddingHorizontal: 16,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#1b2b54',
  },
  label: {
    color: '#eaf0ff',
    fontSize: IS_XSMALL ? 14 : 16,
    fontWeight: '700',
  },

  sheetWrap: {
    ...StyleSheet.absoluteFillObject,
    paddingTop: StatusBar.currentHeight || 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    height: Math.min(560, H * 0.82),
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    overflow: 'hidden',
    borderColor: '#263a6b',
    borderWidth: 1,
  },
  sheetInner: { flex: 1, backgroundColor: 'rgba(0,0,0,0.28)' },
  sheetHeader: {
    height: 56,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomColor: 'rgba(255,255,255,0.12)',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetTitle: { color: '#FFD761', fontSize: 16, fontWeight: '800', letterSpacing: 0.6 },
  sheetText: {
    marginTop: 12,
    color: '#e8eeff',
    fontSize: IS_XSMALL ? 14 : 15,
    lineHeight: IS_XSMALL ? 20 : 22,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowRadius: 4,
  },
});
