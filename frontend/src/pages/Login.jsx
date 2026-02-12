import { useState } from 'react';
import {
    Box, Card, CardContent, TextField, Button, Typography, Alert,
    InputAdornment, IconButton, CircularProgress, useTheme, Tabs, Tab,
} from '@mui/material';
import { Visibility, VisibilityOff, Wifi as WifiIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
    const theme = useTheme();
    const navigate = useNavigate();
    const { login, register } = useAuth();
    const [tab, setTab] = useState(0);
    const [form, setForm] = useState({ username: '', email: '', password: '', role: 'halladmin' });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        let result;
        if (tab === 0) {
            result = await login(form.email, form.password);
        } else {
            result = await register(form.username, form.email, form.password, form.role);
        }

        setLoading(false);
        if (result.success) {
            navigate('/');
        } else {
            setError(result.message);
        }
    };

    return (
        <Box
            sx={{
                minHeight: '100vh',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: theme.palette.mode === 'dark'
                    ? 'linear-gradient(135deg, #0B1120 0%, #1a1a3e 50%, #0B1120 100%)'
                    : 'linear-gradient(135deg, #E8EAF6 0%, #C5CAE9 50%, #E8EAF6 100%)',
                p: 2,
            }}
        >
            <Card sx={{ width: '100%', maxWidth: 440, position: 'relative', overflow: 'visible' }}>
                {/* Logo */}
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: -4 }}>
                    <Box
                        sx={{
                            width: 72, height: 72, borderRadius: 3,
                            background: 'linear-gradient(135deg, #6C9FFF 0%, #7C4DFF 100%)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: '0 8px 32px rgba(108, 159, 255, 0.35)',
                        }}
                    >
                        <WifiIcon sx={{ color: '#fff', fontSize: 36 }} />
                    </Box>
                </Box>

                <CardContent sx={{ p: 4, pt: 3 }}>
                    <Typography variant="h5" align="center" sx={{ mb: 0.5 }}>
                        ExamControl
                    </Typography>
                    <Typography variant="body2" align="center" sx={{ color: 'text.secondary', mb: 3 }}>
                        IoT Smart Exam Management System
                    </Typography>

                    <Tabs
                        value={tab}
                        onChange={(_, v) => { setTab(v); setError(''); }}
                        variant="fullWidth"
                        sx={{ mb: 3, '& .MuiTab-root': { textTransform: 'none', fontWeight: 600 } }}
                    >
                        <Tab label="Sign In" />
                        <Tab label="Register" />
                    </Tabs>

                    {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>{error}</Alert>}

                    <Box component="form" onSubmit={handleSubmit}>
                        {tab === 1 && (
                            <TextField
                                fullWidth label="Username" margin="normal"
                                value={form.username}
                                onChange={(e) => setForm({ ...form, username: e.target.value })}
                                required
                                autoComplete="username"
                            />
                        )}
                        <TextField
                            fullWidth label="Email" type="email" margin="normal"
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            required
                            autoComplete="email"
                        />
                        <TextField
                            fullWidth label="Password" margin="normal"
                            type={showPassword ? 'text' : 'password'}
                            value={form.password}
                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                            required
                            autoComplete={tab === 0 ? 'current-password' : 'new-password'}
                            InputProps={{
                                endAdornment: (
                                    <InputAdornment position="end">
                                        <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                                            {showPassword ? <VisibilityOff /> : <Visibility />}
                                        </IconButton>
                                    </InputAdornment>
                                ),
                            }}
                        />
                        <Button
                            type="submit" fullWidth variant="contained" size="large"
                            disabled={loading}
                            sx={{ mt: 3, py: 1.5 }}
                        >
                            {loading ? <CircularProgress size={24} color="inherit" /> : tab === 0 ? 'Sign In' : 'Create Account'}
                        </Button>
                    </Box>
                </CardContent>
            </Card>
        </Box>
    );
};

export default Login;
