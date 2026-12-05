import { useId, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { textAlignStart } from './rtl';
import { T } from './Text';
import { useTheme } from './ThemeContext';
import { fonts, radius } from './theme';

/** Prototype `.f`: label above a text box. `rows` > 1 makes it multi-line. */
export function Field({
  label,
  rows = 1,
  ref,
  ...input
}: Omit<TextInputProps, 'style'> & { label: string; rows?: number; ref?: Ref<TextInputInstance> }) {
  const { colors, accent } = useTheme();
  const id = useId();
  const multiline = rows > 1;
  return (
    <View style={styles.wrap}>
      <T variant="why" nativeID={id} style={{ fontFamily: fonts.bodyMedium, color: colors.ink }}>
        {label}
      </T>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityLabelledBy={id}
        multiline={multiline}
        placeholderTextColor={colors.muted}
        selectionColor={accent}
        autoCorrect={false}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[
          styles.input,
          {
            backgroundColor: colors.bg,
            borderColor: colors.inputLine,
            color: colors.ink,
            textAlign: textAlignStart(),
            minHeight: multiline ? 28 * rows + 20 : 46,
          },
        ]}
        {...input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  input: {
    borderWidth: 1,
    borderRadius: radius.control,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 27,
    writingDirection: 'rtl',
  },
});
