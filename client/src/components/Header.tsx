import { Link as RouterLink, useNavigate, useLocation } from 'react-router-dom';
import { useState } from 'react';

import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Drawer,
  Stack,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';

import { colors } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { getUser } from '../utils/sessionUtils';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, toggleSidebar] = useState(false);
  const sidebarOptions = [
    'Dashboard',
    'Availability',
    'Bidding',
    'Shift Trading',
    'Onboarding',
    'My Monitor',
  ];
  const sidebarManagerOptions = [
    'Availability',
    'Bidding',
    'Shift Trading',
    'Assign Shifts',
    // 'Data',
    'Shift Templates',
    'Onboarding',
    'HR',
    'Monitor',
    'My Monitor',
  ];
  const sideBarAdminOptions = [
    'Dashboard',
    'Availability',
    'Bidding',
    'Shift Trading',
    'Assign Shifts',
    // 'Data',
    'Shift Templates',
    'Manage Users',
    'Billing',
    'Onboarding',
    'HR',
    'Monitor',
    'My Monitor',
  ];
  const u = getUser();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <AppBar position="static" color="primary" enableColorOnDark>
      <Toolbar sx={{ gap: 2 }}>
        {user && (
          <div>
            <MenuIcon
              sx={{ marginTop: 0.5 }}
              color="inherit"
              onClick={() => toggleSidebar(true)}
            ></MenuIcon>
            <Drawer
              open={open}
              onClose={() => {
                toggleSidebar(false);
              }}
              sx={{
                '& .MuiDrawer-paper': {
                  width: '15vw',
                  minWidth: '150px',
                  maxWidth: '250px',
                },
              }}
            >
              <Stack direction="column">
                <Stack
                  direction="row"
                  sx={{
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    padding: 2,
                  }}
                >
                  <MenuIcon
                    sx={{ marginTop: 0.5 }}
                    color="inherit"
                    onClick={() => toggleSidebar(false)}
                  ></MenuIcon>
                  <Typography
                    sx={{ marginX: 2, color: colors.light.background }}
                    variant="h6"
                  >
                    Minishift
                  </Typography>
                </Stack>
                {u &&
                  (u.role === 'employee' || u.role === 'team_leader') &&
                  sidebarOptions.map((item, index) => (
                    <Button
                      key={index}
                      onClick={() =>
                        navigate(`/${item.toLowerCase().replace(' ', '-')}`)
                      }
                      sx={{ p: 2 }}
                    >
                      {item}
                    </Button>
                  ))}
                {u &&
                  u.role === 'manager' &&
                  sidebarManagerOptions.map((item, index) => (
                    <Button
                      key={index}
                      onClick={() =>
                        navigate(`/${item.toLowerCase().replace(' ', '-')}`)
                      }
                    >
                      {item}{' '}
                    </Button>
                  ))}
                {u &&
                  u.role === 'admin' &&
                  sideBarAdminOptions.map((item, index) => (
                    <Button
                      key={index}
                      onClick={() =>
                        navigate(`/${item.toLowerCase().replace(' ', '-')}`)
                      }
                    >
                      {item}{' '}
                    </Button>
                  ))}
              </Stack>
            </Drawer>
          </div>
        )}
        <Typography
          variant="h6"
          component={RouterLink}
          to="/"
          sx={{ color: 'inherit', textDecoration: 'none', flexGrow: 1 }}
        >
          Minishift
        </Typography>

        {!user ? (
          <Box sx={{ display: 'flex', gap: 1 }}>
            {location.pathname !== '/register' && location.pathname !== '/' && (
              <Button color="inherit" component={RouterLink} to="/register">
                Register
              </Button>
            )}
            {location.pathname !== '/login' && location.pathname !== '/' && (
              <Button color="inherit" component={RouterLink} to="/login">
                Login
              </Button>
            )}
          </Box>
        ) : (
          <Button color="inherit" onClick={handleLogout}>
            Logout
          </Button>
        )}
      </Toolbar>
    </AppBar>
  );
}
