import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  SafeAreaView, View, StyleSheet, Text, Image, Pressable, Animated, Easing,
  Dimensions, TextInput, KeyboardAvoidingView, Platform, ImageBackground,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Video from 'react-native-video';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'GameLevel'>;

const BTN_BACK = require('../assets/btn_back_triangle.png');
const BTN_HINT = require('../assets/btn_hint.png');
const BTN_CLOSE = require('../assets/btn_close_x.png');
const KEY_BG = require('../assets/key_bg.png');
const CLEAR_X = require('../assets/input_clear_x.png');
const SUBMIT_OK = require('../assets/input_submit_check.png');
const QUESTION_BG = require('../assets/question_panel.png');
const VIDEO_COMPLETED = require('../assets/level_completed.MP4');

const { width: W, height: H } = Dimensions.get('window');
const IS_SMALL = H < 720 || W < 360;

const STORAGE_UNLOCK = '@unlocked_level';
const STORAGE_HINTS = '@hints_count';
const STORAGE_LAST = '@last_level';
const STORAGE_ORDER = '@levels_order';

type Level = { task: string; hint: string; answer: string };

const LEVELS: Level[] = [
  { task: 'Compute: 18 / 3', hint: 'Think “divide evenly.”', answer: '6' },
  { task: '15 + 9 - 7 = ?', hint: 'Do it left to right.', answer: '17' },
  { task: '3 * (4 + 5) = ?', hint: 'Parentheses first.', answer: '27' },
  { task: 'Doubling a number and subtracting 6 gives 20. What’s the number?', hint: 'Undo operations in reverse.', answer: '13' },
  { task: 'What is the smallest two-digit multiple of 7?', hint: 'Start at 7 and step by 7s.', answer: '14' },
  { task: 'A square hull plate has side 8. Find its perimeter.', hint: 'A square has four equal sides.', answer: '32' },
  { task: 'Find 40% of 250.', hint: 'Ten percent × 4.', answer: '100' },
  { task: 'Average (mean) of 12, 18, 24?', hint: 'Sum, then divide by how many.', answer: '18' },
  { task: 'Two consecutive integers sum to 89. Larger one?', hint: 'Consecutive means one apart.', answer: '45' },
  { task: 'LCM(6, 15) = ?', hint: '6=2·3, 15=3·5.', answer: '30' },
  { task: 'Triangle has angles 35° and 75°. Third angle?', hint: 'Triangles total 180°.', answer: '70' },
  { task: 'gcd(84, 36) = ?', hint: 'Factor or Euclid.', answer: '12' },
  { task: '5^2 + 3^3 = ?', hint: 'Powers before +.', answer: '52' },
  { task: 'Solve 3(x - 4) = 2x + 5. Find x.', hint: 'Expand, collect terms.', answer: '17' },
  { task: 'Fill sequence: 2, 6, 18, 54, ?', hint: 'Same multiplier?', answer: '162' },
  { task: 'Add to 123 to reach next multiple of 50.', hint: 'Aim for 150.', answer: '27' },
  { task: 'Rectangle area 96, width 6. Length?', hint: 'Area = L × W.', answer: '16' },
  { task: 'Pipe A 10 min, B 15 min. Together?', hint: 'Add rates, invert.', answer: '6' },
  { task: 'Two dice: in how many outcomes sum = 9?', hint: 'List ordered pairs.', answer: '4' },
  { task: 'Solve 2^x = 128.', hint: '128 = 2^?', answer: '7' },
  { task: 'Smallest prime > 50?', hint: 'Check 51–55.', answer: '53' },
  { task: 'Median of 7, 11, 14, 2, 18.', hint: 'Sort then middle.', answer: '11' },
  { task: 'Sum of interior angles of hexagon?', hint: '(n-2)×180°.', answer: '720' },
  { task: 'x + y = 25, x - y = 7. Find y.', hint: 'Add eqs to get x.', answer: '9' },
  { task: 'Smallest 3-digit palindrome divisible by 3?', hint: 'Digit sum test.', answer: '111' },
  { task: 'Remainder of 10^5 mod 7?', hint: 'Reduce base mod 7.', answer: '5' },
  { task: 'How many positive divisors of 360?', hint: '360=2^a·3^b·5^c.', answer: '24' },
  { task: 'Find n if 1+2+...+n = 210.', hint: 'n(n+1)/2.', answer: '20' },
  { task: '750 km/h for 2.4 h. Distance?', hint: 'speed×time.', answer: '1800' },
  { task: 'Smallest n with 3n ≡ 1 (mod 10).', hint: 'Try last digits.', answer: '7' },
  { task: 'Two rockets: 80 & 100 km/h, 540 km apart. Hours to meet?', hint: 'Speeds add.', answer: '3' },
  { task: 'LCM(24, 40, 90) = ?', hint: 'Highest prime powers.', answer: '360' },
  { task: 'First n odd numbers sum to 441. n = ?', hint: 'Sum = n^2.', answer: '21' },
  { task: 'Two dice: outcomes with sum ≥ 10?', hint: 'List tail sums.', answer: '6' },
  { task: 'Right triangle legs 9 & 12. Hypotenuse?', hint: '9^2+12^2.', answer: '15' },
  { task: 'Solve 3^x = 81 * 9.', hint: 'Base 3.', answer: '6' },
  { task: 'Tank: A 4h, B 6h, leak 12h. Minutes to fill?', hint: '1/4+1/6−1/12.', answer: '180' },
  { task: 'Smallest x: x≡2(mod5), x≡3(mod7).', hint: 'March by fives.', answer: '17' },
  { task: 'Arithmetic seq starts 5, diff 3. 40th term?', hint: 'a40=5+39·3.', answer: '122' },
  { task: 'Rectangle diagonal 25, width 7. Length?', hint: 'L^2+7^2=25^2.', answer: '24' },
  { task: '2x+3y=13, 3x+2y=12. Find x.', hint: 'Align, subtract.', answer: '2' },
  { task: 'Permutations of "ROCKET"?', hint: 'All distinct.', answer: '720' },
  { task: 'Sum of proper divisors of 28.', hint: 'Perfect number.', answer: '28' },
  { task: 'Write 45 in binary.', hint: '32+8+4+1.', answer: '101101' },
  { task: 'Determinant (3 5; 7 2).', hint: 'ad−bc.', answer: '-29' },
  { task: 'Largest root of x^2−14x+24=0.', hint: 'Discriminant square.', answer: '12' },
  { task: 'Cargo −20% then +25% from 200. Final?', hint: 'Two burns balance.', answer: '200' },
  { task: 'Tokens 7 and 11 to total 100: min tokens?', hint: 'Lock 11s mod 7.', answer: '12' },
  { task: 'Sum first 50 odd numbers.', hint: 'Perfect squares.', answer: '2500' },
  { task: '2-card hands both aces?', hint: 'C(4,2).', answer: '6' },
  { task: 'Smallest x: x≡1(mod3),2(mod4),3(mod5).', hint: '5k+3 check.', answer: '58' },
  { task: 'Circle circumference 62.8, π=3.14. Radius?', hint: 'C=2πr.', answer: '10' },
  { task: 'Solve 9^x = 27^2.', hint: 'Base 3.', answer: '3' },
  { task: 'Ways to choose 3 from 10.', hint: 'C(10,3).', answer: '120' },
  { task: 'Fibonacci 1,1,2,3,5,… 10th term?', hint: 'Count carefully.', answer: '55' },
  { task: 'Weighted avg 72,84,90 with weights 1,2,3.', hint: '(72*1+84*2+90*3)/6.', answer: '85' },
  { task: 'Handshakes among 30 people.', hint: 'C(30,2).', answer: '435' },
  { task: 'If log2(x)+log2(x/4)=5, find x^2.', hint: 'Combine logs.', answer: '128' },
  { task: 'Diagonals of 20-gon.', hint: 'n(n−3)/2.', answer: '170' },
  { task: 'Sum of digits of 9^5.', hint: 'Compute first.', answer: '27' },
];

const shuffle = (arr: number[]) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export default function GameLevelScreen({ navigation, route }: Props) {
  const levelNumber = Math.max(1, Math.min(LEVELS.length, route.params?.level || 1));

  const [order, setOrder] = useState<number[]>([]);
  const [hints, setHints] = useState(0);
  const [answer, setAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<'none' | 'wrong' | 'correct'>('none');
  const [showVideo, setShowVideo] = useState(false);

  const hintAnim = useRef(new Animated.Value(0)).current;
  const videoTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    (async () => {
      const savedOrder = await AsyncStorage.getItem(STORAGE_ORDER);
      if (savedOrder) {
        setOrder(JSON.parse(savedOrder));
      } else {
        const def = Array.from({ length: LEVELS.length }, (_, i) => i);
        setOrder(def);
        await AsyncStorage.setItem(STORAGE_ORDER, JSON.stringify(def));
      }
      const h = Number((await AsyncStorage.getItem(STORAGE_HINTS)) || '0');
      setHints(h);
      await AsyncStorage.setItem(STORAGE_LAST, String(levelNumber));
    })();
    return () => {
      if (videoTimerRef.current) clearTimeout(videoTimerRef.current);
    };
  }, [levelNumber]);

  const qIndex = useMemo(() => {
    if (!order.length) return levelNumber - 1;
    return order[levelNumber - 1] ?? 0;
  }, [order, levelNumber]);

  useEffect(() => {
    Animated.timing(hintAnim, {
      toValue: showHint ? 1 : 0,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [showHint, hintAnim]);

  const useHint = async () => {
    if (hints <= 0 || showHint) return;
    const newH = hints - 1;
    setHints(newH);
    await AsyncStorage.setItem(STORAGE_HINTS, String(newH));
    setAnswer(LEVELS[qIndex].answer);
    setShowHint(true);
  };

  const goNextOrReset = async () => {
    if (levelNumber < LEVELS.length) {
      navigation.replace('GameLevel', { level: levelNumber + 1 });
    } else {
      const newOrder = shuffle(Array.from({ length: LEVELS.length }, (_, i) => i));
      await AsyncStorage.setItem(STORAGE_ORDER, JSON.stringify(newOrder));
      await AsyncStorage.setItem(STORAGE_UNLOCK, '1');
      await AsyncStorage.setItem(STORAGE_LAST, '1');
      navigation.replace('Levels');
    }
  };

  const submit = async () => {
    if (!answer.trim()) return;
    const correct = answer.trim() === LEVELS[qIndex].answer;

    if (correct) {
      setFeedback('correct');

      const currentUnlocked = Number((await AsyncStorage.getItem(STORAGE_UNLOCK)) || '1');
      const target = Math.max(currentUnlocked, levelNumber + 1);
      await AsyncStorage.setItem(STORAGE_UNLOCK, String(target));
      await AsyncStorage.setItem(STORAGE_LAST, String(Math.min(target, LEVELS.length)));

      setShowVideo(true);
      if (videoTimerRef.current) clearTimeout(videoTimerRef.current);
      videoTimerRef.current = setTimeout(() => {
        setShowVideo(false);
        goNextOrReset();
      }, 5000);
    } else {
      setFeedback('wrong');
      setTimeout(() => setFeedback('none'), 1100);
    }
  };

  const pushDigit = (d: string) => setAnswer(s => (s + d).slice(0, 12));
  const clearAnswer = () => setAnswer('');

  const keypadDigits = useMemo(() => ['1','2','3','4','5','6','7','8','9','0'], []);

  const GLOBAL_OFFSET = 10;
  const AFTER_HEADER_OFFSET = 30;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.header, { paddingTop: 6 + GLOBAL_OFFSET + (Platform.OS === 'android' ? 60 : 0) }]}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10}><Image source={BTN_BACK} style={styles.headerBtn} /></Pressable>
        <Text style={styles.levelText}>LEVEL {levelNumber}</Text>
        <View style={styles.rightBtns}>
          <Pressable onPress={useHint} hitSlop={8}>
            <View style={styles.hintWrap}>
              <Image source={BTN_HINT} style={styles.headerBtn} />
              <View style={styles.badge}><Text style={styles.badgeText}>{hints}</Text></View>
            </View>
          </Pressable>
          <Pressable onPress={() => navigation.replace('Main')} hitSlop={10}><Image source={BTN_CLOSE} style={[styles.headerBtn, { marginLeft: 8 }]} /></Pressable>
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ height: (IS_SMALL ? 10 : 16) + AFTER_HEADER_OFFSET }} />

        <ImageBackground
          source={QUESTION_BG}
          resizeMode="stretch"
          style={[styles.questionBg, { width: W - 32, height: IS_SMALL ? 170 : 200 }]}
          imageStyle={{ borderRadius: 14 }}
        >
          <Text style={[styles.task, { fontSize: IS_SMALL ? 18 : 20 }]}>
            {LEVELS[qIndex]?.task}
          </Text>
        </ImageBackground>

        {showHint && (
          <Animated.View
            style={[
              styles.hintBanner,
              { opacity: hintAnim, transform: [{ translateY: hintAnim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] },
            ]}
          >
            <Text style={styles.hintText}>Hint: {LEVELS[qIndex]?.hint}</Text>
          </Animated.View>
        )}

        <View style={styles.answerRow}>
          <TextInput
            style={styles.answerInput}
            value={answer}
            onChangeText={setAnswer}
            keyboardType="numeric"
            placeholder="Answer"
            placeholderTextColor="#6f7aa0"
          />
          <Pressable onPress={clearAnswer} hitSlop={8}><Image source={CLEAR_X} style={styles.sideBtn} /></Pressable>
          <Pressable onPress={submit} hitSlop={8}><Image source={SUBMIT_OK} style={[styles.sideBtn, { marginLeft: 8 }]} /></Pressable>
        </View>

        <View style={styles.keypad}>
          {keypadDigits.map((d) => (
            <Pressable key={d} onPress={() => pushDigit(d)} style={styles.key}>
              <Image source={KEY_BG} style={styles.keyBg} />
              <Text style={styles.keyText}>{d}</Text>
            </Pressable>
          ))}
        </View>

        {feedback === 'wrong' && <Text style={styles.feedbackWrong}>Off-course. The rocket missed its target!</Text>}
      </KeyboardAvoidingView>

      {showVideo && (
        <View style={styles.videoOverlay} pointerEvents="none">
          <Video
            source={VIDEO_COMPLETED}
            style={styles.video}
            resizeMode="cover"
            muted
            repeat={false}
            onError={() => {}}
            onEnd={() => {}}
            paused={false}
            ignoreSilentSwitch="obey"
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const P = 16;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#071631' },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: P },
  headerBtn: { width: 32, height: 32, resizeMode: 'contain' },
  rightBtns: { flexDirection: 'row', alignItems: 'center' },
  levelText: { color: '#FFD23B', fontSize: 18, fontWeight: '800' },

  questionBg: {
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 16,
    justifyContent: 'center',
    borderRadius: 14,
  },
  task: { color: '#ffffff', textAlign: 'center', lineHeight: 26, fontWeight: '700' },

  hintWrap: { position: 'relative' },
  badge: {
    position: 'absolute', right: -6, top: -6,
    backgroundColor: '#FFD23B', borderRadius: 10, minWidth: 20, height: 20,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  badgeText: { color: '#101010', fontWeight: '800', fontSize: 12 },

  hintBanner: {
    alignSelf: 'center',
    marginTop: 12,
    backgroundColor: '#6E49FF',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  hintText: { color: '#fff', fontSize: 14, fontWeight: '600' },

  answerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingHorizontal: P },
  answerInput: {
    flex: 1, height: 52, borderRadius: 12, backgroundColor: '#0E1D3D', borderWidth: 1, borderColor: '#24385f',
    color: '#fff', paddingHorizontal: 12, fontSize: 20, fontWeight: '800',
  },
  sideBtn: { width: 44, height: 44, resizeMode: 'contain', marginLeft: 8 },

  keypad: { marginTop: 12, paddingHorizontal: P, flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
  key: { width: (W - P * 2 - 16) / 5, height: 50, alignItems: 'center', justifyContent: 'center' },
  keyBg: { ...StyleSheet.absoluteFillObject, width: undefined, height: undefined, resizeMode: 'stretch', borderRadius: 10 },
  keyText: { color: '#FFFFFF', fontSize: 20, fontWeight: '900' },

  feedbackWrong: { textAlign: 'center', color: '#FF6B6B', marginTop: 10, fontWeight: '700' },

  videoOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'black' },
  video: { width: '100%', height: '100%' },
});
