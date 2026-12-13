import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { View } from 'react-native';
import { HelperText, TextInput, type TextInputProps } from 'react-native-paper';

type FormTextInputProps<T extends FieldValues> = Omit<TextInputProps, 'value' | 'onChangeText' | 'onBlur' | 'error'> & {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  helperText?: string;
};

/** React Hook Form–bound Paper text input that shows Zod validation messages. */
export function FormTextInput<T extends FieldValues>({
  control,
  name,
  label,
  helperText,
  testID,
  ...inputProps
}: FormTextInputProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
        <View>
          <TextInput
            mode="outlined"
            label={label}
            value={value == null ? '' : String(value)}
            onChangeText={onChange}
            onBlur={onBlur}
            error={Boolean(error)}
            accessibilityLabel={label}
            testID={testID ?? `input-${name}`}
            {...inputProps}
          />
          {error?.message || helperText ? (
            <HelperText type={error ? 'error' : 'info'} visible testID={`helper-${name}`}>
              {error?.message ?? helperText}
            </HelperText>
          ) : null}
        </View>
      )}
    />
  );
}
