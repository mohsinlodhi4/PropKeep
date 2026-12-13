import { zodResolver } from '@hookform/resolvers/zod';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { useForm } from 'react-hook-form';
import { Button } from 'react-native-paper';
import { z } from 'zod';

import { FormTextInput } from '@/components/form-text-input';

import { renderWithProviders } from '../../test/test-utils';

const schema = z.object({ name: z.string().trim().min(2, 'Name must be at least 2 characters') });
type Values = z.infer<typeof schema>;

function TestForm({ onValid }: { onValid: (values: Values) => void }) {
  const { control, handleSubmit } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: '' } });
  return (
    <>
      <FormTextInput control={control} name="name" label="Property name" />
      <Button onPress={() => void handleSubmit(onValid)()}>Save</Button>
    </>
  );
}

describe('FormTextInput with Zod', () => {
  it('shows the Zod message and does not submit invalid input', async () => {
    const onValid = jest.fn();
    await renderWithProviders(<TestForm onValid={onValid} />);
    await act(async () => {
      fireEvent.press(screen.getByText('Save'));
    });
    expect(await screen.findByText('Name must be at least 2 characters')).toBeOnTheScreen();
    expect(onValid).not.toHaveBeenCalled();
  });

  it('submits parsed values when valid', async () => {
    const onValid = jest.fn();
    await renderWithProviders(<TestForm onValid={onValid} />);
    fireEvent.changeText(screen.getByTestId('input-name'), '  Green Villa  ');
    await act(async () => {
      fireEvent.press(screen.getByText('Save'));
    });
    await waitFor(() => expect(onValid).toHaveBeenCalledTimes(1));
    expect(onValid.mock.calls[0][0]).toEqual({ name: 'Green Villa' });
    expect(screen.queryByText('Name must be at least 2 characters')).toBeNull();
  });
});
