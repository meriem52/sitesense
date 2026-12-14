import { fireEvent, render, screen } from '@testing-library/react-native';
import RoomRow from '../src/components/RoomRow';
import StatCard from '../src/components/StatCard';
import Status from '../src/components/Status';
import type { Room } from '../src/api/types';

const room: Room = {
  id: 2,
  name: 'Salle Everest',
  type: 'MEETING',
  floor: 1,
  areaM2: 40,
  building: 'Campus Nord',
};

describe('RoomRow', () => {
  it('affiche la salle et réagit au clic', async () => {
    const onPress = jest.fn();
    await render(<RoomRow room={room} onPress={onPress} />);
    expect(screen.getByText('Salle Everest')).toBeTruthy();
    expect(screen.getByText('Réunion · Campus Nord · Étage 1')).toBeTruthy();
    expect(screen.getByText('40 m²')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledWith(room);
  });
});

describe('StatCard', () => {
  it('affiche valeur et unité', async () => {
    await render(<StatCard label="Énergie / jour" value={4.5} unit="kWh" />);
    expect(screen.getByLabelText('Énergie / jour : 4.5 kWh')).toBeTruthy();
  });
});

describe('Status', () => {
  it('affiche une erreur avec un bouton Réessayer', async () => {
    const onRetry = jest.fn();
    await render(<Status loading={false} error="Réseau indisponible" onRetry={onRetry} />);
    expect(screen.getByText('Réseau indisponible')).toBeTruthy();
    await fireEvent.press(screen.getByText('Réessayer'));
    expect(onRetry).toHaveBeenCalled();
  });
});
