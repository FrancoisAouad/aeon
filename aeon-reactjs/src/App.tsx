/* eslint-disable prettier/prettier */
import { Provider } from 'react-redux';
import { store } from './store/store'; // Ensure this path matches your file structure
import { AppRouter } from './router/router';

export const App = () => {
  return (
    <Provider store={store}>
      <div className="App">
        <AppRouter />
      </div>
    </Provider>
  );
};