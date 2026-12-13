import type { StyleProp, TextStyle } from 'react-native';
import { Text } from 'react-native-paper';

import { formatMoney, type CurrencyCode } from '@/lib/money';

type MoneyTextProps = {
  minor: number;
  currency: CurrencyCode;
  variant?: 'bodySmall' | 'bodyMedium' | 'bodyLarge' | 'titleSmall' | 'titleMedium' | 'titleLarge' | 'headlineSmall';
  style?: StyleProp<TextStyle>;
  testID?: string;
};

/** Displays an integer minor-unit amount with its currency. */
export function MoneyText({ minor, currency, variant = 'bodyMedium', style, testID }: MoneyTextProps) {
  return (
    <Text variant={variant} style={style} testID={testID}>
      {formatMoney(minor, currency)}
    </Text>
  );
}
