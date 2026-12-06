import { Platform, StyleSheet } from 'react-native';

/**
 * Designsystem v2 (bento) – samme tokens som webben.
 * Genereret med ui-ux-pro-max og tjekket mod WCAG 2.1 AA.
 */
export const colors = {
  bg: '#f4f4f1',
  card: '#ffffff',
  ink: '#16171d',
  ink2: '#26272f',
  muted: '#5f6170',
  mutedOnInk: '#c4c5cf',
  primary: '#2b44c4',
  primaryTint: '#e8ecfb',
  price: '#ffd43b',
  danger: '#b42318',
  border: '#8a8c99',
  hairline: '#e6e6e1',
};

/** Plads i bunden af lister, så det sidste kort kan scrolle fri af den flydende fanebjælke */
export const TAB_BAR_SPACE = 120;

export const mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

const shadow = Platform.select({
  ios: { shadowColor: '#16171d', shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  android: { elevation: 2 },
  default: { boxShadow: '0 1px 2px rgba(22,23,29,0.04), 0 8px 24px rgba(22,23,29,0.06)' },
});

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  tile: {
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 18,
    marginBottom: 12,
    ...shadow,
  },
  title: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  h2: { fontSize: 18, fontWeight: '700', color: colors.ink, letterSpacing: -0.2 },
  body: { fontSize: 16, color: colors.ink },
  muted: { color: colors.muted, fontSize: 14 },
  error: { color: colors.danger, fontWeight: '600', marginVertical: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink, marginBottom: 6 },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 50,
    marginBottom: 14,
    backgroundColor: colors.card,
    fontSize: 16,
    color: colors.ink,
  },
  button: {
    backgroundColor: colors.primary,
    minHeight: 50, // touch target ≥ 44 (WCAG 2.5.5)
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
  },
  buttonText: { color: 'white', fontWeight: '700', fontSize: 16 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] }, // feedback i det øjeblik man trykker
  price: {
    alignSelf: 'flex-start',
    backgroundColor: colors.price,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 8,
    fontSize: 22,
    fontWeight: '800',
    color: colors.ink,
    overflow: 'hidden',
  },
  iconBubble: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
