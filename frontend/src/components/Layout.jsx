import { useState } from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
    Box, Drawer, AppBar, Toolbar, Typography, List, ListItem, ListItemButton,
    ListItemIcon, ListItemText, IconButton, Avatar, Menu, MenuItem, Divider,
    useTheme, useMediaQuery, Tooltip, Badge,
} from '@mui/material';
import {
    Dashboard as DashboardIcon,
    School as SchoolIcon,
    MeetingRoom as HallIcon,
    PlayCircle as ControlIcon,
    Assessment as LogIcon,
    Menu as MenuIcon,
    DarkMode as DarkModeIcon,
    LightMode as LightModeIcon,
    Logout as LogoutIcon,
    Person as PersonIcon,
    Wifi as WifiIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';

const DRAWER_WIDTH = 260;

const navItems = [
    { path: '/', label: 'Dashboard', icon: <DashboardIcon /> },
    { path: '/exams', label: 'Exams', icon: <SchoolIcon /> },
    { path: '/exam-control', label: 'Exam Control', icon: <ControlIcon /> },
    { path: '/halls', label: 'Halls', icon: <HallIcon /> },
    { path: '/logs', label: 'Logs & Reports', icon: <LogIcon /> },
];

const Layout = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const [mobileOpen, setMobileOpen] = useState(false);
    const [anchorEl, setAnchorEl] = useState(null);
    const { user, logout } = useAuth();
    const { mode, toggleTheme } = useThemeMode();

    const handleDrawerToggle = () => setMobileOpen(!mobileOpen);

    const handleLogout = () => {
        setAnchorEl(null);
        logout();
        navigate('/login');
    };

    const drawerContent = (
        <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            {/* Logo */}
            <Box sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box
                    sx={{
                        width: 40, height: 40, borderRadius: 2,
                        background: 'linear-gradient(135deg, #6C9FFF 0%, #7C4DFF 100%)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                >
                    <WifiIcon sx={{ color: '#fff', fontSize: 22 }} />
                </Box>
                <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                        ExamControl
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem' }}>
                        IoT Exam System
                    </Typography>
                </Box>
            </Box>

            <Divider sx={{ mx: 2 }} />

            {/* Nav Items */}
            <List sx={{ px: 1.5, py: 2, flex: 1 }}>
                {navItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                        <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
                            <ListItemButton
                                onClick={() => {
                                    navigate(item.path);
                                    if (isMobile) setMobileOpen(false);
                                }}
                                sx={{
                                    borderRadius: 2,
                                    py: 1.2,
                                    backgroundColor: isActive
                                        ? theme.palette.mode === 'dark'
                                            ? 'rgba(108, 159, 255, 0.12)'
                                            : 'rgba(21, 101, 192, 0.08)'
                                        : 'transparent',
                                    color: isActive ? 'primary.main' : 'text.secondary',
                                    '&:hover': {
                                        backgroundColor: isActive
                                            ? theme.palette.mode === 'dark'
                                                ? 'rgba(108, 159, 255, 0.16)'
                                                : 'rgba(21, 101, 192, 0.12)'
                                            : theme.palette.mode === 'dark'
                                                ? 'rgba(255,255,255,0.04)'
                                                : 'rgba(0,0,0,0.04)',
                                    },
                                }}
                            >
                                <ListItemIcon
                                    sx={{
                                        minWidth: 40,
                                        color: isActive ? 'primary.main' : 'text.secondary',
                                    }}
                                >
                                    {item.icon}
                                </ListItemIcon>
                                <ListItemText
                                    primary={item.label}
                                    primaryTypographyProps={{ fontWeight: isActive ? 600 : 400, fontSize: '0.9rem' }}
                                />
                                {isActive && (
                                    <Box
                                        sx={{
                                            width: 4, height: 24, borderRadius: 2,
                                            background: 'linear-gradient(180deg, #6C9FFF, #7C4DFF)',
                                        }}
                                    />
                                )}
                            </ListItemButton>
                        </ListItem>
                    );
                })}
            </List>

            {/* User Info */}
            <Box sx={{ p: 2 }}>
                <Box
                    sx={{
                        p: 1.5, borderRadius: 2,
                        backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                        display: 'flex', alignItems: 'center', gap: 1.5,
                    }}
                >
                    <Avatar
                        sx={{
                            width: 36, height: 36, fontSize: '0.85rem',
                            background: 'linear-gradient(135deg, #6C9FFF 0%, #7C4DFF 100%)',
                        }}
                    >
                        {user?.username?.charAt(0).toUpperCase() || 'A'}
                    </Avatar>
                    <Box sx={{ flex: 1, overflow: 'hidden' }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2 }} noWrap>
                            {user?.username || 'Admin'}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', textTransform: 'capitalize' }}>
                            {user?.role || 'admin'}
                        </Typography>
                    </Box>
                </Box>
            </Box>
        </Box>
    );

    return (
        <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
            {/* Sidebar */}
            <Drawer
                variant={isMobile ? 'temporary' : 'permanent'}
                open={isMobile ? mobileOpen : true}
                onClose={handleDrawerToggle}
                sx={{
                    width: DRAWER_WIDTH,
                    flexShrink: 0,
                    '& .MuiDrawer-paper': {
                        width: DRAWER_WIDTH,
                        boxSizing: 'border-box',
                        borderRight: `1px solid ${theme.palette.divider}`,
                        backgroundColor: theme.palette.background.paper,
                    },
                }}
            >
                {drawerContent}
            </Drawer>

            {/* Main content */}
            <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                {/* Top bar */}
                <AppBar
                    position="sticky"
                    elevation={0}
                    sx={{
                        bgcolor: theme.palette.background.paper,
                        borderBottom: `1px solid ${theme.palette.divider}`,
                        color: 'text.primary',
                    }}
                >
                    <Toolbar sx={{ gap: 1 }}>
                        {isMobile && (
                            <IconButton onClick={handleDrawerToggle} edge="start">
                                <MenuIcon />
                            </IconButton>
                        )}
                        <Box sx={{ flex: 1 }} />
                        <Tooltip title={`Switch to ${mode === 'dark' ? 'light' : 'dark'} mode`}>
                            <IconButton onClick={toggleTheme} sx={{ color: 'text.secondary' }}>
                                {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
                            </IconButton>
                        </Tooltip>
                        <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ color: 'text.secondary' }}>
                            <PersonIcon />
                        </IconButton>
                        <Menu
                            anchorEl={anchorEl}
                            open={Boolean(anchorEl)}
                            onClose={() => setAnchorEl(null)}
                            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                        >
                            <MenuItem disabled>
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>{user?.email}</Typography>
                            </MenuItem>
                            <Divider />
                            <MenuItem onClick={handleLogout}>
                                <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
                                Logout
                            </MenuItem>
                        </Menu>
                    </Toolbar>
                </AppBar>

                {/* Page content */}
                <Box sx={{ flex: 1, p: { xs: 2, md: 3 }, overflow: 'auto' }}>
                    <Outlet />
                </Box>
            </Box>
        </Box>
    );
};

export default Layout;
