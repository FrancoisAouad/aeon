import { Provider } from 'react-redux';
import { store } from './store/store';
import { AppRouter } from './router/router';

export const App: React.FC = () => (
  <Provider store={store}>
    <AppRouter />
  </Provider>
);