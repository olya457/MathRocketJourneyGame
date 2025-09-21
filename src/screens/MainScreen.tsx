import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  SafeAreaView,
  StyleSheet,
  Image,
  ImageBackground,
  Pressable,
  Text,
  Modal,
  Animated,
  Easing,
  Dimensions,
  StatusBar,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Main'>;

const BG           = require('../assets/main_screen_background.png');
const ROCKET       = require('../assets/rocket.png');
const STAR         = require('../assets/Layer_1.png');
const BTN_PLAY     = require('../assets/btn_play.png');
const BTN_SPEED    = require('../assets/btn_speed_game.png');
const BTN_SETTINGS = require('../assets/btn_settings.png');

const { width: W, height: H } = Dimensions.get('window');
const IS_SMALL  = W < 360 || H < 720;
const IS_XSMALL = W < 330 || H < 660;

const BTN_W       = IS_XSMALL ? 232 : IS_SMALL ? 260 : 300;
const BTN_H       = IS_XSMALL ? 62  : IS_SMALL ? 70  : 78;
const BUTTON_GAP  = IS_SMALL ? 6 : 8;

const STORAGE_HINTS       = '@hints_count';
const STORAGE_LAST_DATE   = '@last_hint_date';
const STORAGE_FIRST_BONUS = '@first_entry_bonus_given';

function todayKey() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}
function seededRandom(seed: number) {
  const x = Math.sin(seed * 999.73) * 43758.5453;
  return x - Math.floor(x);
}
type StarCfg = { left: number; top: number; pulse: Animated.Value };

export default function MainScreen({ navigation }: Props) {
  const [showDaily, setShowDaily] = useState(false);
  const [hints, setHints] = useState(1);

  const fadePlay     = useRef(new Animated.Value(0)).current;
  const fadeSpeed    = useRef(new Animated.Value(0)).current;
  const fadeSettings = useRef(new Animated.Value(0)).current;

  const rocketScale  = useRef(new Animated.Value(1)).current;
  const rocketFade   = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem(STORAGE_HINTS);
      if (saved === null) await AsyncStorage.setItem(STORAGE_HINTS, '1');
      setHints(saved ? Number(saved) : 1);

      const first = await AsyncStorage.getItem(STORAGE_FIRST_BONUS);
      if (!first) {
        const start = (saved ? Number(saved) : 1) + 1;
        await AsyncStorage.setItem(STORAGE_HINTS, String(start));
        await AsyncStorage.setItem(STORAGE_FIRST_BONUS, '1');
        setHints(start);
      }
    })();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      Animated.timing(fadePlay,     { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
      Animated.timing(fadeSpeed,    { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
      Animated.timing(fadeSettings, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
      });});
    }, 3000);
    return () => clearTimeout(t);
  }, [fadePlay, fadeSpeed, fadeSettings]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(rocketScale, { toValue: 1.035, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(rocketScale, { toValue: 0.99,  duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(rocketFade,  { toValue: 0.95, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(rocketFade,  { toValue: 1,    duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [rocketScale, rocketFade]);

  const onPressPlay = async () => {
    const last = await AsyncStorage.getItem(STORAGE_LAST_DATE);
    const tk = todayKey();
    if (last !== tk) setShowDaily(true);
    else navigation.navigate('Levels');
  };
  const acceptDaily = async () => {
    const tk = todayKey();
    const current = Number((await AsyncStorage.getItem(STORAGE_HINTS)) || '0') + 1;
    await AsyncStorage.setItem(STORAGE_HINTS, String(current));
    await AsyncStorage.setItem(STORAGE_LAST_DATE, tk);
    setHints(current);
    setShowDaily(false);
    navigation.navigate('Levels');
  };

  const baseRocket = IS_XSMALL ? 300 : IS_SMALL ? 336 : 362;
  const baseHeaderTop = IS_XSMALL ? 6 : IS_SMALL ? 10 : 14;
  const baseTopStarsH = IS_XSMALL ? 52 : IS_SMALL ? 58 : 72;
  const baseBottomStarsH = IS_XSMALL ? 40 : IS_SMALL ? 46 : 56;
  const baseGapAfterRocket = IS_XSMALL ? 4 : IS_SMALL ? 6 : 8;

  const { rocketSize, topStarsH, bottomStarsH, headerTop } = useMemo(() => {
    const reservedBottom = 24;
    const buttonsBlockH = BTN_H * 3 + BUTTON_GAP * 2;
    const fixedBlocks = baseHeaderTop + baseTopStarsH + baseBottomStarsH + baseGapAfterRocket;
    const need = fixedBlocks + baseRocket + buttonsBlockH + reservedBottom;
    if (need <= H) {
      return {
        rocketSize: baseRocket,
        topStarsH: baseTopStarsH,
        bottomStarsH: baseBottomStarsH,
        headerTop: baseHeaderTop,
      };
    }
    const overflow = need - H;
    const newRocket = Math.max(220, baseRocket - overflow);
    const scale = newRocket / baseRocket;
    return {
      rocketSize: newRocket,
      topStarsH: Math.max(36, Math.round(baseTopStarsH * (0.85 + 0.15 * scale))),
      bottomStarsH: Math.max(30, Math.round(baseBottomStarsH * (0.85 + 0.15 * scale))),
      headerTop: Math.max(4, Math.round(baseHeaderTop * (0.8 + 0.2 * scale))),
    };
  }, [H]);

  const STAR_SIZE   = rocketSize < 300 ? 22 : (IS_XSMALL ? 20 : IS_SMALL ? 24 : 28);
  const zoneWidth   = Math.min(W - 40, rocketSize + (IS_SMALL ? 50 : 60));
  const zoneLeft    = (W - zoneWidth) / 2;

  const starsTop = useMemo<StarCfg[]>(() => {
    const items: StarCfg[] = [];
    const placed: { x: number; y: number }[] = [];
    const MIN_DIST = STAR_SIZE + 8;
    for (let i = 0; i < 5; i++) {
      let tries = 0;
      while (tries < 50) {
        tries++;
        const left = zoneLeft + Math.floor(seededRandom(i * 13 + tries + 1) * (zoneWidth - STAR_SIZE));
        const top  = Math.floor(seededRandom(i * 17 + tries + 2) * (topStarsH - STAR_SIZE));
        const cx = left + STAR_SIZE / 2; const cy = top + STAR_SIZE / 2;
        const ok = placed.every(p => {
          const dx = p.x - cx; const dy = p.y - cy;
          return dx*dx + dy*dy >= MIN_DIST*MIN_DIST;
        });
        if (!ok) continue;
        placed.push({ x: cx, y: cy });
        items.push({ left, top, pulse: new Animated.Value(0) });
        break;
      }
    }
    return items;
  }, [zoneLeft, zoneWidth, topStarsH, STAR_SIZE]);

  const starsBottom = useMemo<StarCfg[]>(() => {
    const items: StarCfg[] = [];
    const placed: { x: number; y: number }[] = [];
    const MIN_DIST = STAR_SIZE + 8;
    for (let i = 0; i < 5; i++) {
      let tries = 0;
      while (tries < 50) {
        tries++;
        const left = zoneLeft + Math.floor(seededRandom(i * 23 + tries + 3) * (zoneWidth - STAR_SIZE));
        const top  = Math.floor(seededRandom(i * 29 + tries + 4) * (bottomStarsH - STAR_SIZE));
        const cx = left + STAR_SIZE / 2; const cy = top + STAR_SIZE / 2;
        const ok = placed.every(p => {
          const dx = p.x - cx; const dy = p.y - cy;
          return dx*dx + dy*dy >= MIN_DIST*MIN_DIST;
        });
        if (!ok) continue;
        placed.push({ x: cx, y: cy });
        items.push({ left, top, pulse: new Animated.Value(0) });
        break;
      }
    }
    return items;
  }, [zoneLeft, zoneWidth, bottomStarsH, STAR_SIZE]);

  useEffect(() => {
    const start = (v: Animated.Value, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(v, { toValue: 1, duration: 680, delay, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 680,       easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ])
      ).start();
    };
    starsTop.forEach((s, i) => start(s.pulse, i * 110));
    starsBottom.forEach((s, i) => start(s.pulse, 220 + i * 110));
  }, [starsTop, starsBottom]);

  return (
    <View style={styles.root}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <ImageBackground source={BG} resizeMode="cover" style={StyleSheet.absoluteFillObject} />

      <SafeAreaView style={styles.safe}>
        <View style={{ alignItems: 'center' }}>
          <View style={{ height: headerTop + (Platform.OS === 'android' ? 50 : 0) }} />

          <View style={{ position: 'relative', width: zoneWidth, height: topStarsH }}>
            {starsTop.map((s, i) => {
              const scale   = s.pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });
              const opacity = s.pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });
              return (
                <Animated.Image
                  key={`top-${i}`}
                  source={STAR}
                  resizeMode="contain"
                  style={{
                    position: 'absolute',
                    width: STAR_SIZE, height: STAR_SIZE,
                    left: s.left - zoneLeft, top: s.top,
                    transform: [{ scale }], opacity,
                  }}
                />
              );
            })}
          </View>

          <Animated.Image
            source={ROCKET}
            resizeMode="contain"
            style={{
              width: rocketSize,
              height: rocketSize,
              opacity: rocketFade,
              transform: [{ scale: rocketScale }],
            }}
          />

          <View style={{ position: 'relative', width: zoneWidth, height: bottomStarsH }}>
            {starsBottom.map((s, i) => {
              const scale   = s.pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });
              const opacity = s.pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });
              return (
                <Animated.Image
                  key={`bot-${i}`}
                  source={STAR}
                  resizeMode="contain"
                  style={{
                    position: 'absolute',
                    width: STAR_SIZE, height: STAR_SIZE,
                    left: s.left - zoneLeft, top: s.top,
                    transform: [{ scale }], opacity,
                  }}
                />
              );
            })}
          </View>

          <View style={{ height: IS_SMALL ? 4 : 8 }} />

          <Animated.View style={{ opacity: fadePlay, transform: [{ translateY: fadePlay.interpolate({ inputRange: [0,1], outputRange: [8,0] }) }] }}>
            <Pressable onPress={onPressPlay} style={styles.btnWrap} hitSlop={8}>
              <Image source={BTN_PLAY} style={styles.btn} resizeMode="contain" />
            </Pressable>
          </Animated.View>

          <Animated.View style={{ marginTop: BUTTON_GAP, opacity: fadeSpeed, transform: [{ translateY: fadeSpeed.interpolate({ inputRange: [0,1], outputRange: [8,0] }) }] }}>
            <Pressable onPress={() => navigation.navigate('SpeedGame')} style={styles.btnWrap} hitSlop={8}>
              <Image source={BTN_SPEED} style={styles.btn} resizeMode="contain" />
            </Pressable>
          </Animated.View>

          <Animated.View style={{ marginTop: BUTTON_GAP, opacity: fadeSettings, transform: [{ translateY: fadeSettings.interpolate({ inputRange: [0,1], outputRange: [8,0] }) }] }}>
            <Pressable onPress={() => navigation.navigate('Settings')} style={styles.btnWrap} hitSlop={8}>
              <Image source={BTN_SETTINGS} style={styles.btn} resizeMode="contain" />
            </Pressable>
          </Animated.View>

          <View style={{ height: 24 }} />
        </View>
      </SafeAreaView>

      <Modal transparent visible={showDaily} animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Daily Hint</Text>
            <Text style={styles.modalText}>
              Your hint for today is ready{'\n'}Claim it to keep your streak alive
            </Text>
            <Pressable onPress={acceptDaily} style={styles.modalBtn}>
              <Text style={styles.modalBtnText}>Okay</Text>
            </Pressable>
            <Text style={styles.modalHints}>Hints: {hints}</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#030F29' },
  safe: { flex: 1 },
  btnWrap: { alignItems: 'center', justifyContent: 'center' },
  btn: { width: BTN_W, height: BTN_H },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  modalCard: {
    width: Math.min(340, W - 40),
    backgroundColor: '#0E1D3D',
    borderRadius: 16,
    padding: IS_SMALL ? 16 : 20,
    borderWidth: 1,
    borderColor: '#263a6b',
    alignItems: 'center',
  },
  modalTitle: { color: '#fff', fontSize: IS_SMALL ? 17 : 18, fontWeight: '800', marginBottom: 8 },
  modalText: { color: '#cfd8ea', fontSize: IS_SMALL ? 14 : 15, textAlign: 'center', lineHeight: IS_SMALL ? 19 : 20, marginBottom: 16 },
  modalBtn: { width: IS_SMALL ? 150 : 160, height: 44, borderRadius: 12, backgroundColor: '#FFD761', alignItems: 'center', justifyContent: 'center' },
  modalBtnText: { color: '#1a1a1a', fontSize: 16, fontWeight: '800' },
  modalHints: { marginTop: 10, color: '#9fb2de', fontSize: 13 },
});
