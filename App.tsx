import React, {useEffect, useMemo, useState} from 'react';
import {
  Pressable,
  processColor,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  enableScreens,
  Screen,
  ScreenStack,
  ScreenStackHeaderConfig,
} from 'react-native-screens';

enableScreens();

// true = one CREATE of a transparent + translucent header (no chips, no remount).
// That is the real bug path. Chip remounts only stop 2–4 from being UPDATEs after red.
const SINGLE_SCREEN_TEST = false;

type ColorCase =
  | 'red'
  | 'transparent'
  | '#00000000'
  | 'rgba(0,0,0,0)'
  | '#FFFFFF00'
  | 'mount-then-transparent';

type Case = {
  id: ColorCase;
  chip: string;
  headerColor: string;
  pageColor: string;
  note: string;
};

const LIME = '#00E676';
const DARK = '#242429';

const CASES: Case[] = [
  {
    id: 'red',
    chip: '1. Red',
    headerColor: '#FF0000',
    pageColor: '#FF0000',
    note: 'Control: both must be red. If not, stop — color never reaches native.',
  },
  {
    id: 'transparent',
    chip: '2. transparent',
    headerColor: 'transparent',
    pageColor: LIME,
    note: 'Bug: header should be lime (see-through). Fail = leftover Material bar.',
  },
  {
    id: '#00000000',
    chip: '3. #00000000',
    headerColor: '#00000000',
    pageColor: LIME,
    note: 'Same as transparent: processColor is 0, so Props 2.0 drops it.',
  },
  {
    id: 'rgba(0,0,0,0)',
    chip: '4. rgba(0,0,0,0)',
    headerColor: 'rgba(0,0,0,0)',
    pageColor: LIME,
    note: 'Same as transparent: also numeric 0.',
  },
  {
    id: '#FFFFFF00',
    chip: '5. #FFFFFF00',
    headerColor: '#FFFFFF00',
    pageColor: LIME,
    note: 'Often OK: alpha 0 but RGB ≠ 0, so the diff usually still sends it.',
  },
  {
    id: 'mount-then-transparent',
    chip: '6. Dark → transparent',
    headerColor: DARK,
    pageColor: DARK,
    note: 'Often OK: after 0.8s, update to transparent. Diff vs previous color, not default.',
  },
];

function SingleTransparentScreen() {
  const processed = processColor('transparent');
  return (
    <ScreenStack style={styles.flex}>
      <Screen activityState={2} style={[styles.screen, {backgroundColor: LIME}]}>
        <ScreenStackHeaderConfig
          title="Transparent header"
          backgroundColor="transparent"
          hideShadow
          translucent
        />
        <StatusBar barStyle="dark-content" />
        <View style={styles.body}>
          <Text style={[styles.headline, {color: '#111111'}]}>
            First mount only. Lime should show through the bar.
          </Text>
          <Text style={[styles.copy, {color: '#111111'}]}>
            FAIL = leftover Material header. processColor={' '}
            {String(processed)}
            {processed === 0 ? ' (0)' : ''}
          </Text>
        </View>
      </Screen>
    </ScreenStack>
  );
}

function ChipRepro() {
  const [colorCase, setColorCase] = useState<ColorCase>('red');
  const [headerColor, setHeaderColor] = useState('#FF0000');
  const [pageColor, setPageColor] = useState('#FF0000');
  // Remount the stack on each chip so cases 2–4 are a CREATE (diff vs
  // C++ default). A red→transparent UPDATE would send 0 and hide the bug.
  const [mountId, setMountId] = useState(0);

  const meta = CASES.find(item => item.id === colorCase)!;

  const selectCase = (next: ColorCase) => {
    const selected = CASES.find(item => item.id === next)!;
    setColorCase(next);
    setMountId(id => id + 1);
    setHeaderColor(selected.headerColor);
    setPageColor(selected.pageColor);
  };

  useEffect(() => {
    if (colorCase !== 'mount-then-transparent') {
      return;
    }
    const timeout = setTimeout(() => {
      setHeaderColor('transparent');
      setPageColor(LIME);
    }, 800);
    return () => clearTimeout(timeout);
  }, [colorCase, mountId]);

  const processed = useMemo(() => processColor(headerColor), [headerColor]);
  const onDark = pageColor === DARK || pageColor === '#FF0000';
  const text = onDark ? '#FFFFFF' : '#111111';

  return (
    <View style={styles.root}>
      <ScreenStack key={mountId} style={styles.flex}>
        <Screen
          activityState={2}
          style={[styles.screen, {backgroundColor: pageColor}]}>
          <ScreenStackHeaderConfig
            title="Header vs page"
            backgroundColor={headerColor}
            hideShadow
            translucent
          />
          <StatusBar barStyle={onDark ? 'light-content' : 'dark-content'} />
          <View style={styles.body}>
            <Text style={[styles.headline, {color: text}]}>
              Header should match this page. FAIL = leftover Material bar.
            </Text>
            <Text style={[styles.copy, {color: text}]}>{meta.note}</Text>
            <View style={[styles.swatch, {borderColor: text}]}>
              <View style={[styles.swatchFill, {backgroundColor: pageColor}]} />
              <Text style={[styles.swatchLabel, {color: text}]}>
                backgroundColor={JSON.stringify(headerColor)}
                {'\n'}
                processColor={String(processed)}
                {processed === 0 ? '  (0 = unset in Props 2.0)' : ''}
              </Text>
            </View>
          </View>
        </Screen>
      </ScreenStack>
      <View style={styles.controls}>
        {CASES.map(item => {
          const selected = item.id === colorCase;
          return (
            <Pressable
              key={item.id}
              onPress={() => selectCase(item.id)}
              style={[
                styles.chip,
                selected && styles.chipSelected,
                (item.id === 'transparent' ||
                  item.id === '#00000000' ||
                  item.id === 'rgba(0,0,0,0)') &&
                  !selected &&
                  styles.chipBug,
              ]}>
              <Text
                style={[
                  styles.chipText,
                  selected && styles.chipTextSelected,
                ]}>
                {item.chip}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function App() {
  if (SINGLE_SCREEN_TEST) {
    return (
      <View style={styles.root}>
        <SingleTransparentScreen />
      </View>
    );
  }
  return <ChipRepro />;
}

const styles = StyleSheet.create({
  root: {flex: 1},
  flex: {flex: 1},
  screen: {flex: 1},
  body: {
    flex: 1,
    paddingTop: 100,
    paddingHorizontal: 16,
    paddingBottom: 140,
  },
  headline: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 24,
  },
  copy: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
  },
  swatch: {
    marginTop: 16,
    borderWidth: 2,
    borderRadius: 12,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
  },
  swatchFill: {
    width: 56,
    height: 56,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.25)',
  },
  swatchLabel: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontFamily: 'monospace',
  },
  controls: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#666',
  },
  chipBug: {
    borderColor: '#C62828',
  },
  chipSelected: {
    backgroundColor: '#111',
    borderColor: '#111',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111',
  },
  chipTextSelected: {
    color: '#FFF',
  },
});
