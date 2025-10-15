import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';
import { Link as RouterLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState }  from 'react';
import { getUser } from '../helpers/session';
import Drawer from '@mui/material/Drawer';
import Stack from "@mui/material/Stack";

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [ open, toggleSidebar ] = useState(false);
  const sidebarOptions =  ["Shifts", "Avaliabilities", "Bidding", "Trade"]; 
  const sidebarManagerOptions = ["Shifts", "Avaliabilities", "Bidding", "Trade", "AssignShifts", "Data"]
  const sideBarAdminOptions = ["Dashboard", "Shifts", "Avaliabilities", "Bidding", "Trade", "AssignShifts", "Data", "Manage Users"];
  const u = getUser();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <AppBar position="static" color="primary" enableColorOnDark>
      <Toolbar sx={{ gap: 2 }}>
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
          <div> 
            <Button color="inherit" onClick={() => toggleSidebar(true)}> Open Taskbar </Button>
            <Drawer open={open} onClose={() => {toggleSidebar(false)}} sx={{"& .MuiDrawer-paper": {width: '10vw'},}}>
                <Stack direction="column">
                    {u && (u.role === "employee" || u.role === "team_leader") && sidebarOptions.map((item, index) => (<Button>{item} </Button>))}
                    {u && u.role === "manager" && sidebarManagerOptions.map((item, index) => (<Button onClick={() => navigate(`/${item.toLowerCase().replace(' ', '-')}`)}>{item} </Button>))}
                    {u && u.role === "admin" && sideBarAdminOptions.map((item, index) => (<Button onClick={() => navigate(`/${item.toLowerCase().replace(' ', '-')}`)}>{item} </Button>))}
                </Stack>
            </Drawer>
            <Button color="inherit" onClick={handleLogout}>Logout</Button>
          </div>
        )}
      </Toolbar>
    </AppBar>
  );
}
