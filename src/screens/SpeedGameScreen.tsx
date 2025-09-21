import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ImageBackground,
  Pressable,
  Dimensions,
  SafeAreaView,
  StatusBar,
  Animated,
  Easing,
  PanResponder,
  Modal,
  findNodeHandle,
  Platform,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'SpeedGame'>;

const BG = require('../assets/background_gra.png');
const ROCKET_INTRO = require('../assets/rocket.png');
const ROCKET_GAME = require('../assets/rocket_g.png');
const BTN_PLAY = require('../assets/btn_play.png');
const TASK_PANEL = require('../assets/task_panel_speed.png');
const BTN_BACK = require('../assets/btn_back_triangle.png');
const TILE_1 = require('../assets/planet_tile_orange.png');
const TILE_2 = require('../assets/planet_tile_purple.png');
const TILE_3 = require('../assets/planet_tile_blue.png');
const TILE_4 = require('../assets/planet_tile_pearl.png');
const HEART = require('../assets/heart.png');
const BTN_PAUSE = require('../assets/btn_pause.png');

const { width: W, height: H } = Dimensions.get('window');
const IS_SMALL = W < 360 || H < 720;
const IS_XSMALL = W < 330 || H < 660;

const PAD = 16;
const INTRO_ROCKET = 362;
const INTRO_BTN_W = 300;
const INTRO_BTN_H = 56;

const TASK_W = Math.min(W - PAD * 2, 340);
const TASK_H = IS_XSMALL ? 56 : IS_SMALL ? 64 : 72;

const TILE_W = (W - PAD * 2 - 12) / 2;
const TILE_H = IS_XSMALL ? 115 : IS_SMALL ? 126 : 136;

const ROCKET_W = IS_XSMALL ? 72 : IS_SMALL ? 84 : 96;
const ROCKET_H = ROCKET_W;

const HEART_W = 35;
const HEART_H = 30;
const PAUSE_W = 50;
const PAUSE_H = 50;

const RUN_MS = 20000;

type Q = { text: string; options: string[]; correct: string };

const SPEED_QUESTIONS: Q[] = [
  { text: '24 / 3 + 8', options: ['14', '16', '18', '12'], correct: '16' },
  { text: '7 * 6 - 9', options: ['27', '39', '33', '31'], correct: '33' },
  { text: '5^2 + 4', options: ['21', '29', '30', '25'], correct: '29' },
  { text: '18 - 4 * 3', options: ['10', '6', '8', '12'], correct: '6' },
  { text: '(9 + 3) / 4', options: ['2', '3', '4', '6'], correct: '3' },
  { text: '8 * 5 / 10', options: ['5', '6', '4', '8'], correct: '4' },
  { text: '3^3 - 7', options: ['17', '19', '20', '21'], correct: '20' },
  { text: '6 * (2 + 5)', options: ['36', '42', '30', '48'], correct: '42' },
  { text: '45 / 9 + 11', options: ['15', '16', '17', '18'], correct: '16' },
  { text: '14 + 28 / 7', options: ['18', '18', '16', '20'], correct: '18' },
];

const shuffle = <T,>(arr: T[]) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export default function SpeedGameScreen({ navigation }: Props) {
  const [mode, setMode] = useState<'intro' | 'game'>('intro');

  const introPulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (mode !== 'intro') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(introPulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(introPulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [mode, introPulse]);

  const [idx, setIdx] = useState(0);
  const [order, setOrder] = useState<number[]>(() => shuffle([...Array(SPEED_QUESTIONS.length).keys()]));
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [hearts, setHearts] = useState(3);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);

  const q = SPEED_QUESTIONS[order[idx]];
  const imgs = [TILE_1, TILE_2, TILE_3, TILE_4];

  const progress = useRef(new Animated.Value(0)).current;
  const progressW = progress.interpolate({ inputRange: [0, 1], outputRange: [0, W - PAD * 2] });
  const qTimerRef = useRef<NodeJS.Timeout | null>(null);

  const rocketXY = useRef(new Animated.ValueXY({ x: (W - ROCKET_W) / 2, y: H * 0.68 })).current;
  const rocketBounce = useRef(new Animated.Value(0)).current;

  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const lockAnim = useRef(new Animated.Value(0)).current;
  const contentFade = useRef(new Animated.Value(0)).current;

  const gridRef = useRef<View>(null);
  const gridOffset = useRef({ x: 0, y: 0 });

  const targetRects = useRef<{ key: string; ax: number; ay: number; w: number; h: number }[]>([]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(rocketBounce, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(rocketBounce, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const clearQuestionTimer = () => {
    if (qTimerRef.current) clearTimeout(qTimerRef.current);
    qTimerRef.current = null;
  };

  const startQuestion = () => {
    clearQuestionTimer();
    progress.stopAnimation();
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: RUN_MS, easing: Easing.linear, useNativeDriver: false }).start();
    qTimerRef.current = setTimeout(() => onTimeout(), RUN_MS);
    rocketXY.setValue({ x: (W - ROCKET_W) / 2, y: H * 0.68 });
    setSelectedIdx(null);
    lockAnim.setValue(0);
    contentFade.setValue(0);
    Animated.timing(contentFade, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };

  useEffect(() => {
    if (mode !== 'game') return;
    setPaused(false);
    setGameOver(false);
    setHearts(3);
    setCorrectCount(0);
    setTotalCount(0);
    setOrder(shuffle(order));
    setIdx(0);
    startQuestion();
    return () => clearQuestionTimer();
  }, [mode]);

  useEffect(() => {
    if (mode !== 'game') return;
    startQuestion();
  }, [idx]);

  const nextQuestion = () => {
    if (idx + 1 >= order.length) {
      setOrder(shuffle(order));
      setIdx(0);
    } else {
      setIdx(i => i + 1);
    }
  };

  const loseHeart = () => {
    setHearts(prev => {
      const left = Math.max(0, prev - 1);
      if (left === 0) {
        clearQuestionTimer();
        setGameOver(true);
      } else {
        nextQuestion();
      }
      return left;
    });
  };

  const onTimeout = () => {
    if (paused || gameOver) return;
    setTotalCount(t => t + 1);
    loseHeart();
  };

  const success = () => {
    clearQuestionTimer();
    setCorrectCount(c => c + 1);
    setTotalCount(t => t + 1);
    nextQuestion();
  };

  const showLockIf = (tileIndex: number | null) => {
    setSelectedIdx(tileIndex);
    Animated.timing(lockAnim, {
      toValue: tileIndex === null ? 0 : 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const checkHover = (cx: number, cy: number) => {
    const hit = targetRects.current.find(r => cx >= r.ax && cx <= r.ax + r.w && cy >= r.ay && cy <= r.ay + r.h);
    if (!hit) return showLockIf(null);
    const tileIndex = Number(hit.key.replace('tile-', ''));
    showLockIf(tileIndex);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => mode === 'game' && !gameOver && !paused,
        onPanResponderMove: (_, g) => {
          if (mode !== 'game' || gameOver || paused) return;
          const nx = Math.max(0, Math.min(W - ROCKET_W, g.moveX - ROCKET_W / 2));
          const ny = Math.max(0, Math.min(H - ROCKET_H, g.moveY - ROCKET_H / 2));
          rocketXY.setValue({ x: nx, y: ny });
          const cx = g.moveX;
          const cy = g.moveY;
          checkHover(cx, cy);
        },
      }),
    [mode, gameOver, paused]
  );

  const onConfirm = () => {
    if (selectedIdx === null || paused || gameOver) return;
    const value = q.options[selectedIdx];
    if (value === q.correct) success();
    else {
      setTotalCount(t => t + 1);
      loseHeart();
    }
  };

  const pauseGame = () => {
    if (paused || gameOver) return;
    progress.stopAnimation();
    clearQuestionTimer();
    setPaused(true);
  };

  const resumeGame = () => {
    if (!paused || gameOver) return;
    setPaused(false);
    let currentV = 0;
    progress.stopAnimation(v => {
      currentV = typeof v === 'number' ? v : 0;
      const left = Math.max(0, (1 - currentV) * RUN_MS);
      Animated.timing(progress, { toValue: 1, duration: left, easing: Easing.linear, useNativeDriver: false }).start();
      qTimerRef.current = setTimeout(() => onTimeout(), left);
    });
  };

  const lockTranslate = lockAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] });
  const lockOpacity = lockAnim;

  const onGridLayout = () => {
    const node = findNodeHandle(gridRef.current);
    if (!node) return;
    (gridRef.current as any).measureInWindow((x: number, y: number) => {
      gridOffset.current = { x, y };
    });
  };

  const registerTileRect = (key: string, x: number, y: number, w: number, h: number) => {
    const ax = gridOffset.current.x + x;
    const ay = gridOffset.current.y + y;
    const idx = targetRects.current.findIndex(r => r.key === key);
    const rect = { key, ax, ay, w, h };
    if (idx >= 0) targetRects.current[idx] = rect;
    else targetRects.current.push(rect);
  };

  return (
    <View style={styles.root}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <ImageBackground source={BG} resizeMode="cover" style={StyleSheet.absoluteFillObject} />

      {mode === 'intro' && (
        <SafeAreaView style={[styles.safeIntro, Platform.OS === 'android' && { paddingTop: 60 }]}>
          <View style={styles.introTopBar}>
            <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
              <Image source={BTN_BACK} style={{ width: 32, height: 42, resizeMode: 'contain' }} />
            </Pressable>
            <Text style={styles.topTitleIntro}>SPEED GAME</Text>
            <View style={{ width: 32, height: 42 }} />
          </View>

          <View style={{ height: 14 }} />
          <Image source={ROCKET_INTRO} style={{ width: INTRO_ROCKET, height: INTRO_ROCKET, resizeMode: 'contain', marginTop: 10 }} />
          <Text style={styles.introTitle}>MATH ROCKET{'\n'}JOURNEY GAME</Text>
          <Pressable onPress={() => setMode('game')} style={{ marginTop: 44 }}>
            <Image source={BTN_PLAY} style={{ width: INTRO_BTN_W, height: INTRO_BTN_H, resizeMode: 'contain' }} />
          </Pressable>

          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              transform: [{ translateY: introPulse.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }],
            }}
          />
        </SafeAreaView>
      )}

      {mode === 'game' && (
        <SafeAreaView style={[styles.safeGame, Platform.OS === 'android' && { paddingTop: 60 }]}>
          <View style={styles.topBarGame}>
            <View style={styles.heartsRow}>
              {[0, 1, 2].map(i => (
                <Image key={`h${i}`} source={HEART} style={{ width: HEART_W, height: HEART_H, marginRight: 8, opacity: i < hearts ? 1 : 0.25 }} />
              ))}
            </View>
            <Pressable hitSlop={8} onPress={pauseGame}>
              <Image source={BTN_PAUSE} style={{ width: PAUSE_W, height: PAUSE_H, resizeMode: 'contain' }} />
            </Pressable>
          </View>

          <View style={{ height: 10 }} />

          <View style={styles.progressBase}>
            <Animated.View style={[styles.progressFill, { width: progressW }]} />
          </View>

          <Animated.View style={{ opacity: contentFade }}>
            <ImageBackground source={TASK_PANEL} resizeMode="stretch" style={[styles.taskPanel, { width: TASK_W, height: TASK_H }]}>
              <Text style={[styles.taskText, IS_SMALL && { fontSize: 16 }]}>{q.text}</Text>
            </ImageBackground>

            <View ref={gridRef} onLayout={onGridLayout} style={styles.grid}>
              {q.options.map((opt, i) => {
                const img = imgs[i % imgs.length];
                const key = `tile-${i}`;
                return (
                  <View
                    key={key}
                    style={[styles.tileBox, { width: TILE_W, height: TILE_H }]}
                    onLayout={e => {
                      const { x, y, width, height } = e.nativeEvent.layout;
                      registerTileRect(key, x, y, width, height);
                    }}
                  >
                    <Image source={img} style={{ width: '100%', height: '100%', resizeMode: 'contain' }} />
                    <Text style={[styles.answerText, IS_SMALL && { fontSize: 16 }]}>{opt}</Text>
                  </View>
                );
              })}
            </View>
          </Animated.View>

          <Animated.View
            {...panResponder.panHandlers}
            style={[
              styles.rocketWrap,
              {
                width: ROCKET_W,
                height: ROCKET_H,
                transform: [
                  { translateX: rocketXY.x },
                  { translateY: rocketXY.y },
                  { translateY: rocketBounce.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
                ],
              },
            ]}
          >
            <Image source={ROCKET_GAME} style={{ width: '100%', height: '100%', resizeMode: 'contain' }} />
          </Animated.View>

          <Animated.View
            pointerEvents={selectedIdx === null || gameOver || paused ? 'none' : 'auto'}
            style={[styles.lockBar, { opacity: lockOpacity, transform: [{ translateY: lockTranslate }] }]}
          >
            <Pressable onPress={onConfirm} style={[styles.lockBtn, { width: Math.min(340, W - 32), height: 60 }]}>
              <Text style={styles.lockText}>Confirm!</Text>
            </Pressable>
          </Animated.View>

          <Modal transparent visible={paused} animationType="fade">
            <View style={styles.modalBackdrop}>
              <View style={styles.modalCard}>
                <Text style={styles.modalTitle}>Hold Position</Text>
                <Text style={styles.modalText}>Recalibrate your course and return when ready</Text>
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                  <Pressable
                    onPress={() => {
                      setPaused(false);
                      setGameOver(false);
                      navigation.goBack();
                    }}
                    style={[styles.modalBtn, { backgroundColor: '#2B3558' }]}
                  >
                    <Text style={[styles.modalBtnText, { color: '#fff' }]}>Menu</Text>
                  </Pressable>
                  <Pressable onPress={resumeGame} style={styles.modalBtn}>
                    <Text style={styles.modalBtnText}>Resume</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </Modal>

          <Modal transparent visible={gameOver && !paused} animationType="fade">
            <View style={styles.modalBackdrop}>
              <View style={styles.modalCard}>
                <Text style={styles.modalTitle}>Mission Report</Text>
                <Text style={styles.modalText}>Run complete.</Text>
                <Text style={styles.modalText}>Correct: {correctCount} / {totalCount}</Text>
                <Pressable
                  onPress={() => {
                    setGameOver(false);
                    navigation.goBack();
                  }}
                  style={styles.modalBtn}
                >
                  <Text style={styles.modalBtnText}>Menu</Text>
                </Pressable>
              </View>
            </View>
          </Modal>
        </SafeAreaView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#030F29' },

  safeIntro: { flex: 1, alignItems: 'center' },
  introTopBar: {
    width: '100%',
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
    marginBottom: 8,
  },
  topTitleIntro: { color: '#FFD761', fontSize: 26, fontWeight: '800', letterSpacing: 0.8, textAlign: 'center' },
  introTitle: { marginTop: 16, color: '#FFFFFF', textAlign: 'center', fontSize: 26, fontWeight: '900', letterSpacing: 1.2 },

  safeGame: { flex: 1, paddingHorizontal: PAD },
  topBarGame: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 },
  heartsRow: { flexDirection: 'row', alignItems: 'center' },

  progressBase: { height: 6, marginTop: 12, marginBottom: 12, backgroundColor: '#6E49FF', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#FFD761', borderRadius: 4 },

  taskPanel: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, marginBottom: 12 },
  taskText: { color: '#ffffff', fontWeight: '800', fontSize: 18, letterSpacing: 0.3 },

  grid: { marginTop: 6, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 18, columnGap: 12 },
  tileBox: { alignItems: 'center', justifyContent: 'flex-end', position: 'relative' },
  answerText: { position: 'absolute', bottom: 10, width: '70%', textAlign: 'center', color: '#FFFFFF', fontWeight: '900', fontSize: 18 },

  rocketWrap: { position: 'absolute', left: 0, top: 0 },

  lockBar: { position: 'absolute', left: 16, right: 16, bottom: 44, alignItems: 'center', justifyContent: 'center' },
  lockBtn: { borderRadius: 12, backgroundColor: '#2BD673', alignItems: 'center', justifyContent: 'center' },
  lockText: { color: '#0A2A12', fontWeight: '800', fontSize: 17 },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  modalCard: {
    width: Math.min(340, W - 40),
    backgroundColor: '#0E1D3D',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#263a6b',
    alignItems: 'center',
  },
  modalTitle: { color: '#fff', fontSize: 18, fontWeight: '800', marginBottom: 8 },
  modalText: { color: '#cfd8ea', fontSize: 15, textAlign: 'center', lineHeight: 20, marginBottom: 8 },
  modalBtn: { minWidth: 120, height: 44, borderRadius: 12, backgroundColor: '#FFD761', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  modalBtnText: { color: '#1a1a1a', fontSize: 16, fontWeight: '800' },
});
