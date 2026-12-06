import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';

/** Følger telefonens "Reducer bevægelse"-indstilling – også hvis den ændres, mens appen er åben */
export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub?.remove();
  }, []);
  return reduce;
}

/**
 * Apple beskriver springs med to tal:
 *  - response: hvor hurtigt den når målet (sekunder)
 *  - dampingRatio: 1 = ingen overshoot, under 1 = bounce
 * React Native vil have stiffness/damping, så her omregnes det (masse = 1).
 */
export function appleSpring(response: number, dampingRatio = 1) {
  const stiffness = Math.pow((2 * Math.PI) / response, 2);
  const damping = (4 * Math.PI * dampingRatio) / response;
  return { stiffness, damping, mass: 1 };
}

/**
 * Lader indhold "lande" med en kritisk dæmpet spring (ingen bounce – der var ingen fart i en gestus).
 * Med "Reducer bevægelse" bruges en blød fade i stedet, så feedbacken bevares uden bevægelse.
 */
export function SpringIn({ children }: { children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = reduce
      ? Animated.timing(progress, { toValue: 1, duration: 200, useNativeDriver: true })
      : Animated.spring(progress, { toValue: 1, ...appleSpring(0.4, 1), useNativeDriver: true });
    animation.start();
  }, [reduce, progress]);

  const translateY = reduce ? 0 : progress.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });

  return <Animated.View style={{ opacity: progress, transform: [{ translateY }] }}>{children}</Animated.View>;
}

/**
 * Følger "Reducer gennemsigtighed" – så bruger vi massive flader i stedet for blur.
 * Indstillingen findes kun på iOS; andre steder falder vi tilbage til "nej".
 */
export function useReduceTransparency() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    if (typeof AccessibilityInfo.isReduceTransparencyEnabled !== 'function') return;
    AccessibilityInfo.isReduceTransparencyEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduce);
    return () => sub?.remove();
  }, []);
  return reduce;
}
