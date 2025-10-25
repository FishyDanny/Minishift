// Central place for client configuration. Use REACT_APP_BACKEND_URL to override in env.
import axios from 'axios';

export const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL || 'http://localhost:3080';

// Ensure cookies are sent with cross-origin requests to the API
axios.defaults.withCredentials = true;
