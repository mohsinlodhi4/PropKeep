import { useTheme } from 'react-native-paper';

import type { AppTheme } from '@/theme/theme';

export const useAppTheme = () => useTheme<AppTheme>();
