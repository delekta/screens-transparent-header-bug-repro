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
  verdict: 'control' | 'bug' | 'often-ok';
  whatShouldHappen: string;
  whatBugLooksLike: string;
};

const LIME = '#00E676';
const DARK = '#242429';

const CASES: Case[] = [
  {
    id: 'red',
    chip: '1. Red (control)',
    headerColor: '#FF0000',
    pageColor: '#FF0000',
    verdict: 'control',
    whatShouldHappen:
      'Header bar and page are the same solid red. Title sits on red. This proves the header does take a color.',
    whatBugLooksLike:
      'If even red leaves a dark/purple Material bar, something else is wrong — stop here.',
  },
  {
    id: 'transparent',
    chip: '2. transparent (bug)',
    headerColor: 'transparent',
    pageColor: LIME,
    verdict: 'bug',
    whatShouldHappen:
      'Header is see-through. The bar behind the title should be this same lime as the page. Header and page match.',
    whatBugLooksLike:
      'Page is lime, but the header stays the default Material color (dark / purple). They do not match. That is this bug.',
  },
  {
    id: '#00000000',
    chip: '3. #00000000',
    headerColor: '#00000000',
    pageColor: LIME,
    verdict: 'bug',
    whatShouldHappen:
      'Same as transparent: numeric 0. Header should be see-through lime, matching the page.',
    whatBugLooksLike:
      'Lime page + leftover Material header. Same zero/undefined collision as transparent.',
  },
  {
    id: 'rgba(0,0,0,0)',
    chip: '4. rgba(0,0,0,0)',
    headerColor: 'rgba(0,0,0,0)',
    pageColor: LIME,
    verdict: 'bug',
    whatShouldHappen:
      'Same as transparent: processColor is 0. Header should match this lime page.',
    whatBugLooksLike:
      'Lime page + leftover Material header.',
  },
  {
    id: '#FFFFFF00',
    chip: '5. #FFFFFF00',
    headerColor: '#FFFFFF00',
    pageColor: LIME,
    verdict: 'often-ok',
    whatShouldHappen:
      'Zero alpha but RGB is not 0, so Props 2.0 often still sends the color. Header should match this lime (see-through).',
    whatBugLooksLike:
      'If this one matches and transparent does not, that confirms the zero/undefined collision.',
  },
  {
    id: 'mount-then-transparent',
    chip: '6. Dark → transparent',
    headerColor: DARK,
    pageColor: DARK,
    verdict: 'often-ok',
    whatShouldHappen:
      'First both are dark (they match). After ~0.8s the header becomes transparent and the page turns lime — they should still match (lime showing through the bar).',
    whatBugLooksLike:
      'This often works because transparent is no longer the C++ default after an update. If step 2 fails and this succeeds, that is the same bug.',
  },
];

export default function App() {
  const [colorCase, setColorCase] = useState<ColorCase>('red');
  const [headerColor, setHeaderColor] = useState('#FF0000');
  const [pageColor, setPageColor] = useState('#FF0000');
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
  const muted = onDark ? '#FFD7D7' : '#1B5E20';

  const rule =
    meta.verdict === 'control'
      ? 'PASS if header color == page color (both red).'
      : 'PASS if the header bar is the same color as this page. FAIL if the bar is a different Material color.';

  return (
    <View style={styles.root}>
      <ScreenStack key={mountId} style={styles.flex}>
        <Screen
          activityState={2}
          style={[styles.screen, {backgroundColor: pageColor}]}>
          <ScreenStackHeaderConfig
            title="Compare bar vs page"
            backgroundColor={headerColor}
            hideShadow
            translucent
          />
          <StatusBar barStyle={onDark ? 'light-content' : 'dark-content'} />
          <View style={styles.body}>
            <Text style={[styles.kicker, {color: muted}]}>
              How to read this
            </Text>
            <Text style={[styles.headline, {color: text}]}>
              Page and header are set to the same color. If they look different,
              the native header dropped the color.
            </Text>
            <Text style={[styles.copy, {color: text}]}>
              Tap 1 (red) first — both should turn red. Then tap 2
              (transparent) — the page turns lime and the header should also
              look lime. A leftover dark/purple toolbar on a lime page is the
              bug.
            </Text>

            <View style={[styles.swatch, {borderColor: text}]}>
              <View style={[styles.swatchFill, {backgroundColor: pageColor}]} />
              <Text style={[styles.swatchLabel, {color: text}]}>
                This page color is what the header should look like.
                {'\n'}
                header backgroundColor={JSON.stringify(headerColor)}
                {'\n'}
                processColor={String(processed)} (0 = same as “unset” on
                Android Props 2.0)
              </Text>
            </View>

            <Text style={[styles.rule, {color: text}]}>{rule}</Text>
            <Text style={[styles.copy, {color: text}]}>
              {meta.whatShouldHappen}
            </Text>
            <Text style={[styles.bug, {color: text}]}>
              {meta.whatBugLooksLike}
            </Text>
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
                item.verdict === 'bug' && !selected && styles.chipBug,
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
  kicker: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  headline: {
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 28,
  },
  copy: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
  },
  rule: {
    marginTop: 14,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
  },
  bug: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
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
