import { useState, useEffect } from 'react';
import { Typography, Box, useTheme } from '@mui/material';

const CountdownTimer = ({ remainingSeconds, status, size = 'medium' }) => {
    const theme = useTheme();
    const [seconds, setSeconds] = useState(remainingSeconds || 0);

    useEffect(() => {
        setSeconds(remainingSeconds || 0);
    }, [remainingSeconds]);

    useEffect(() => {
        if (status !== 'running' || seconds <= 0) return;

        const interval = setInterval(() => {
            setSeconds((prev) => {
                if (prev <= 1) {
                    clearInterval(interval);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [status, seconds > 0]);

    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    const formatNum = (n) => String(n).padStart(2, '0');
    const timeString = hours > 0
        ? `${formatNum(hours)}:${formatNum(mins)}:${formatNum(secs)}`
        : `${formatNum(mins)}:${formatNum(secs)}`;

    const getColor = () => {
        if (status === 'paused') return theme.palette.warning.main;
        if (status === 'completed') return theme.palette.text.secondary;
        if (seconds <= 300) return theme.palette.error.main; // < 5 min
        if (seconds <= 900) return theme.palette.warning.main; // < 15 min
        return theme.palette.success.main;
    };

    const fontSize = size === 'large' ? '2.5rem' : size === 'small' ? '1.2rem' : '1.6rem';

    return (
        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
            <Typography
                sx={{
                    fontFamily: '"Inter", monospace',
                    fontSize,
                    fontWeight: 700,
                    color: getColor(),
                    letterSpacing: '0.05em',
                    transition: 'color 0.3s',
                }}
            >
                {timeString}
            </Typography>
            {status === 'running' && seconds > 0 && (
                <Box
                    sx={{
                        width: 8, height: 8, borderRadius: '50%',
                        backgroundColor: getColor(),
                        animation: 'pulse 1.5s infinite',
                        '@keyframes pulse': {
                            '0%': { opacity: 1, transform: 'scale(1)' },
                            '50%': { opacity: 0.4, transform: 'scale(0.8)' },
                            '100%': { opacity: 1, transform: 'scale(1)' },
                        },
                    }}
                />
            )}
        </Box>
    );
};

export default CountdownTimer;
