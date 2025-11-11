/* eslint-disable react-hooks/exhaustive-deps */
import { FC, PropsWithChildren, useEffect } from 'react';
import { Dimensions, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolate,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const MAX_TRANSLATE_Y = -SCREEN_HEIGHT + 200;

type Props = {
  onClose?: () => void;
  visible?: boolean;
};

export const BottomSheet: FC<PropsWithChildren<Props>> = ({
  children,
  onClose,
  visible = false,
}) => {
  const translateY = useSharedValue(0);
  const context = useSharedValue({ y: 0 });
  const gesture = Gesture.Pan()
    .onStart(() => {
      context.value = { y: translateY.value };
    })
    .onUpdate(e => {
      translateY.value = context.value.y + e.translationY;
      translateY.value = Math.max(translateY.value, MAX_TRANSLATE_Y);
    })
    .onEnd(() => {
      if (translateY.value > -SCREEN_HEIGHT / 3) {
        // If released above threshold, snap back to partially open
        translateY.value = withSpring(-SCREEN_HEIGHT / 3, { damping: 50 });
      } else if (translateY.value <= -SCREEN_HEIGHT / 3) {
        // If dragged up enough, open fully
        translateY.value = withSpring(MAX_TRANSLATE_Y, { damping: 50 });
      }
    });

  useEffect(() => {
    translateY.value = withSpring(-SCREEN_HEIGHT / 3, { damping: 50 });
  }, []);

  // Try to require a BlurView for real native blur, fallback to translucent view
  // @ts-ignore
  let BlurView: any = null;
  try {
    // @ts-ignore
    BlurView = require('@react-native-community/blur').BlurView;
  } catch {
    BlurView = null;
  }

  const rOverlayStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      translateY.value,
      [MAX_TRANSLATE_Y, -SCREEN_HEIGHT / 3, 0],
      [0.85, 0.6, 0],
      Extrapolate.CLAMP,
    );
    return { opacity };
  });

  const rBottomSheetStyle = useAnimatedStyle(() => {
    const borderRadius = interpolate(
      translateY.value,
      [MAX_TRANSLATE_Y + 50, MAX_TRANSLATE_Y],
      [25, 5],
      Extrapolate.CLAMP,
    );
    return {
      borderRadius,
      transform: [{ translateY: translateY.value }],
    };
  });
  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      presentationStyle="overFullScreen"
      onRequestClose={() => {
        translateY.value = withSpring(0, { damping: 50 });
        onClose?.();
      }}
    >
      <GestureDetector gesture={gesture}>
        <Animated.View style={styles.fullscreen} pointerEvents="box-none">
          <Pressable
            style={styles.overlayPressable}
            onPress={() => {
              translateY.value = withSpring(0, { damping: 50 });
              onClose?.();
            }}
          >
            <Animated.View
              style={[styles.overlay, rOverlayStyle]}
              pointerEvents="auto"
            >
              {BlurView ? (
                // Use native BlurView when available
                // @ts-ignore
                <BlurView
                  style={StyleSheet.absoluteFill}
                  blurType="light"
                  blurAmount={10}
                />
              ) : (
                // Fallback translucent background
                <View style={StyleSheet.absoluteFill} />
              )}
            </Animated.View>
          </Pressable>

          <Animated.View
            style={[styles.bottomSheetContainer, rBottomSheetStyle]}
          >
            <View style={styles.line} />
            {children}
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fullscreen: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: SCREEN_HEIGHT,
    zIndex: 1,
  },
  overlayPressable: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
    zIndex: 1,
  },
  line: {
    width: 36,
    height: 4,
    backgroundColor: 'grey',
    alignSelf: 'center',
    marginVertical: 15,
    borderRadius: 2,
  },
  bottomSheetContainer: {
    height: SCREEN_HEIGHT,
    width: '100%',
    backgroundColor: '#fff',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    position: 'absolute',
    top: SCREEN_HEIGHT,
    zIndex: 2,
  },
});


// use like this
//   <BottomSheet visible={true}>
//     <UserForm initialValues={userData} onSubmit={handleUserSubmit} />
//    
//   </BottomSheet>
// )}
