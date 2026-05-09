/**
 * Type augmentation for React Native TV props.
 *
 * In RN 0.81 the TV-specific props (isTVSelectable, hasTVPreferredFocus,
 * onFocus, onBlur, nextFocusDown/Up/Left/Right) are present in the native
 * ViewPropTypes but are not always surfaced on TouchableOpacity's type
 * definition. This declaration merges them in.
 */
import 'react-native';

declare module 'react-native' {
    interface TouchableOpacityProps {
        isTVSelectable?: boolean;
        hasTVPreferredFocus?: boolean;
        nextFocusDown?: number;
        nextFocusForward?: number;
        nextFocusLeft?: number;
        nextFocusRight?: number;
        nextFocusUp?: number;
        onFocus?: () => void;
        onBlur?: () => void;
    }

    interface TouchableHighlightProps {
        isTVSelectable?: boolean;
        hasTVPreferredFocus?: boolean;
    }

    interface TouchableNativeFeedbackProps {
        isTVSelectable?: boolean;
        hasTVPreferredFocus?: boolean;
    }
}
