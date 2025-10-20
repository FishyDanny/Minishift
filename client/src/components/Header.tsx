import { Link as RouterLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';
import { getUser } from '../helpers/session';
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
export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, toggleSidebar] = useState(false);
  const sidebarOptions = ['Shifts', 'Avaliabilities', 'Bidding', 'Trade'];
  const sidebarManagerOptions = [
    'Shifts',
    'Avaliabilities',
    'Bidding',
    'Trade',
    'AssignShifts',
    'Data',
  ];
  alskfashfasf;
  const sideBarAdminOptions = [
    'Dashboard',
    'Shifts',
    'Avaliabilities',
    'Bidding',
    'Trade',
    'AssignShifts',
    'Data',
    'Manage Users',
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
              sx={{ '& .MuiDrawer-paper': { width: '15vw' } }}
            >
              <Stack direction="column">
                <Stack
                  direction="row"
                  sx={{
                    py: 2,
                    px: 3,
                    mb: 1,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                  }}
                >
                  <MenuIcon
                    sx={{ marginTop: 0.5 }}
                    color="inherit"
                    onClick={() => toggleSidebar(false)}
                  ></MenuIcon>
                  <Typography sx={{ paddingLeft: 2 }} variant="h6">
                    Shiftopia
                  </Typography>
                </Stack>
                {u &&
                  (u.role === 'employee' || u.role === 'team_leader') &&
                  sidebarOptions.map((item, index) => (
                    <Button key={index}>{item} </Button>
                  ))}
                {u &&
                  u.role === 'manager' &&
                  sidebarManagerOptions.map((item, index) => (
                    <Button
                      key={index}
                      sx={{ p: 2, my: 10 }}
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
          Shiftopia
        </Typography>

        {!user ? (
          <Box sx={{ display: 'flex', gap: 1 }}>
            {location.pathname !== '/register' && (
              <Button color="inherit" component={RouterLink} to="/register">
                Register
              </Button>
            )}
            {location.pathname !== '/login' && (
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
