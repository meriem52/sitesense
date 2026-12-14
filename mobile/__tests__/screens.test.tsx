import { render, screen, waitFor } from '@testing-library/react-native';
import RoomsScreen from '../src/app/index';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const rooms = [
  { id: 1, name: 'Open space A', type: 'OFFICE', floor: 1, areaM2: 180, building: 'Campus Nord' },
  { id: 6, name: 'Laboratoire capteurs', type: 'LAB', floor: 0, areaM2: 120, building: 'Atelier Sud' },
];

describe('Écran Salles', () => {
  afterEach(() => jest.restoreAllMocks());

  it("charge et affiche la liste depuis l'API", async () => {
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, json: async () => rooms } as Response);
    await render(<RoomsScreen />);
    await waitFor(() => expect(screen.getByText('Laboratoire capteurs')).toBeTruthy());
    expect(screen.getByText('Open space A')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3000/api/rooms');
  });

  it("affiche l'erreur si l'API ne répond pas", async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network request failed'));
    await render(<RoomsScreen />);
    await waitFor(() => expect(screen.getByText('Network request failed')).toBeTruthy());
    expect(screen.getByText('Réessayer')).toBeTruthy();
  });
});
