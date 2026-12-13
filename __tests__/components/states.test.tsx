import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { MoneyText } from '@/components/money-text';
import { QueryStateView } from '@/components/query-state-view';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { AppError } from '@/lib/errors';

import { renderWithProviders } from '../../test/test-utils';

describe('state components', () => {
  it('LoadingState shows its message', async () => {
    await renderWithProviders(<LoadingState message="Loading properties…" />);
    expect(screen.getByText('Loading properties…')).toBeOnTheScreen();
  });

  it('EmptyState renders an action that fires', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<EmptyState title="No properties" message="Add one" action={{ label: 'Add property', onPress }} />);
    fireEvent.press(screen.getByText('Add property'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ErrorState shows a user-safe message and retries', async () => {
    const onRetry = jest.fn();
    await renderWithProviders(<ErrorState error={{ code: '42501', message: 'policy xyz on table abc' }} onRetry={onRetry} />);
    expect(screen.getByText('You do not have permission to perform this action.')).toBeOnTheScreen();
    expect(screen.queryByText(/policy xyz/)).toBeNull();
    fireEvent.press(screen.getByText('Try again'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('MoneyText formats minor units', async () => {
    await renderWithProviders(<MoneyText minor={125050} currency="PKR" />);
    expect(screen.getByText('PKR 1,250.50')).toBeOnTheScreen();
  });
});

describe('QueryStateView', () => {
  const base = { refetch: jest.fn() };
  const renderChild = (items: string[]) => <Text>{items.join(',')}</Text>;

  it('renders loading', async () => {
    await renderWithProviders(
      <QueryStateView query={{ ...base, data: undefined, error: null, isPending: true, isError: false }}>{renderChild}</QueryStateView>,
    );
    expect(screen.getByTestId('loading-state')).toBeOnTheScreen();
  });

  it('renders error with retry wired to refetch', async () => {
    const refetch = jest.fn();
    await renderWithProviders(
      <QueryStateView
        query={{ refetch, data: undefined, error: new AppError('network', 'Offline'), isPending: false, isError: true }}>
        {renderChild}
      </QueryStateView>,
    );
    expect(screen.getByText('Offline')).toBeOnTheScreen();
    fireEvent.press(screen.getByText('Try again'));
    expect(refetch).toHaveBeenCalled();
  });

  it('renders empty state when isEmpty matches', async () => {
    await renderWithProviders(
      <QueryStateView
        query={{ ...base, data: [] as string[], error: null, isPending: false, isError: false }}
        isEmpty={(d) => d.length === 0}
        empty={{ title: 'No units yet' }}>
        {renderChild}
      </QueryStateView>,
    );
    expect(screen.getByText('No units yet')).toBeOnTheScreen();
  });

  it('renders data', async () => {
    await renderWithProviders(
      <QueryStateView
        query={{ ...base, data: ['A', 'B'], error: null, isPending: false, isError: false }}
        isEmpty={(d) => d.length === 0}>
        {renderChild}
      </QueryStateView>,
    );
    expect(screen.getByText('A,B')).toBeOnTheScreen();
  });
});
