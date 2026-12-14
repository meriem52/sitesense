// La vue 3D (WebGL) ne peut pas tourner dans Jest : on remplace le composant par un faux.
jest.mock('./src/components/Room3D', () => {
  const { Text } = require('react-native');
  return { __esModule: true, default: () => <Text>Salle 3D</Text> };
});
