import { createBrowserRouter } from 'react-router-dom';
import App from '../App';
import Auth from '../pages/Auth';
import RootError from '../pages/RootError';
import appLoader from './loaders/appLoader';
import loginLoader from './loaders/loginLoader';
import resetPasswordLoader from './loaders/resetPasswordLoader';
import loginAction from './actions/loginAction';
import registerAction from './actions/registerAction';
import resetLinkAction from './actions/resetLinkAction';
import resetPasswordAction from './actions/resetPasswordAction';

const authRoutes = [
  ['login', loginAction],
  ['register', registerAction],
  ['reset-link', resetLinkAction],
  ['reset-password', resetPasswordAction],
];

const router = createBrowserRouter([
  {
    path: '/:conversationId?',
    element: <App />,
    loader: appLoader,
    errorElement: <RootError />,
    hydrateFallbackElement: (
      <div
        className='loading'
        role='status'
      >
        Opening FangAI…
      </div>
    ),
  },
  ...authRoutes.map(([page, action]) => ({
    path: '/' + page,
    element: <Auth page={page} />,
    loader: page === 'reset-password' ? resetPasswordLoader : loginLoader,
    action,
    errorElement: <RootError />,
    hydrateFallbackElement: null,
  })),
]);

export default router;
