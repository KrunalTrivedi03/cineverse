import { familyFor, fontsReady } from "@/theme/typography";
import React from "react";
import {
    Text as RNText,
    TextInput as RNTextInput,
    StyleSheet,
    type StyleProp,
    type TextInputProps,
    type TextProps,
    type TextStyle,
} from "react-native";

/**
 * Applies the app typeface. Existing code keeps writing `fontWeight: '600'`; here that is translated to the
 * matching font file (custom fonts need a separate family per weight), so every screen stays consistent.
 */
function withFont(style: StyleProp<TextStyle>): StyleProp<TextStyle> {
  if (!fontsReady()) return style;
  const { fontWeight, fontFamily, ...rest } = StyleSheet.flatten(style) ?? {};
  return {
    ...rest,
    fontFamily: fontFamily ?? familyFor(fontWeight as string | undefined),
  };
}

export const Text = React.forwardRef<React.ComponentRef<typeof RNText>, TextProps>(function Text(
  { style, ...rest },
  ref,
) {
  return <RNText ref={ref} {...rest} style={withFont(style)} />;
});

export const TextInput = React.forwardRef<React.ComponentRef<typeof RNTextInput>, TextInputProps>(
  function TextInput({ style, ...rest }, ref) {
    return <RNTextInput ref={ref} {...rest} style={withFont(style)} />;
  },
);
