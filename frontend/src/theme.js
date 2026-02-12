import { createTheme } from '@mui/material/styles';

const getTheme = (mode) =>
    createTheme({
        palette: {
            mode,
            ...(mode === 'dark'
                ? {
                    primary: { main: '#6C9FFF', light: '#9DBFFF', dark: '#3D7BFF' },
                    secondary: { main: '#7C4DFF', light: '#B388FF', dark: '#651FFF' },
                    success: { main: '#4CAF50', light: '#81C784', dark: '#388E3C' },
                    warning: { main: '#FFA726', light: '#FFB74D', dark: '#F57C00' },
                    error: { main: '#EF5350', light: '#E57373', dark: '#D32F2F' },
                    info: { main: '#29B6F6', light: '#4FC3F7', dark: '#0288D1' },
                    background: {
                        default: '#0B1120',
                        paper: '#111827',
                    },
                    text: {
                        primary: '#F1F5F9',
                        secondary: '#94A3B8',
                    },
                    divider: 'rgba(148, 163, 184, 0.12)',
                }
                : {
                    primary: { main: '#1565C0', light: '#42A5F5', dark: '#0D47A1' },
                    secondary: { main: '#7C4DFF', light: '#B388FF', dark: '#651FFF' },
                    success: { main: '#2E7D32', light: '#4CAF50', dark: '#1B5E20' },
                    warning: { main: '#ED6C02', light: '#FF9800', dark: '#E65100' },
                    error: { main: '#D32F2F', light: '#EF5350', dark: '#C62828' },
                    info: { main: '#0288D1', light: '#03A9F4', dark: '#01579B' },
                    background: {
                        default: '#F0F4F8',
                        paper: '#FFFFFF',
                    },
                    text: {
                        primary: '#1E293B',
                        secondary: '#64748B',
                    },
                }),
        },
        typography: {
            fontFamily: '"Inter", "Roboto", "Helvetica Neue", Arial, sans-serif',
            h4: { fontWeight: 700, letterSpacing: '-0.02em' },
            h5: { fontWeight: 700, letterSpacing: '-0.01em' },
            h6: { fontWeight: 600 },
            subtitle1: { fontWeight: 500 },
            subtitle2: { fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase', fontSize: '0.75rem' },
            button: { fontWeight: 600, letterSpacing: '0.02em' },
        },
        shape: { borderRadius: 12 },
        components: {
            MuiButton: {
                styleOverrides: {
                    root: {
                        borderRadius: 10,
                        padding: '10px 24px',
                        textTransform: 'none',
                        fontWeight: 600,
                        boxShadow: 'none',
                        '&:hover': { boxShadow: '0 4px 12px rgba(0,0,0,0.15)' },
                    },
                    containedPrimary: {
                        background: mode === 'dark'
                            ? 'linear-gradient(135deg, #6C9FFF 0%, #7C4DFF 100%)'
                            : 'linear-gradient(135deg, #1565C0 0%, #7C4DFF 100%)',
                    },
                },
            },
            MuiCard: {
                styleOverrides: {
                    root: {
                        borderRadius: 16,
                        border: mode === 'dark' ? '1px solid rgba(148, 163, 184, 0.08)' : '1px solid rgba(0,0,0,0.06)',
                        boxShadow: mode === 'dark'
                            ? '0 4px 24px rgba(0, 0, 0, 0.3)'
                            : '0 1px 4px rgba(0,0,0,0.06)',
                        backgroundImage: 'none',
                    },
                },
            },
            MuiPaper: {
                styleOverrides: {
                    root: { backgroundImage: 'none' },
                },
            },
            MuiTableCell: {
                styleOverrides: {
                    head: {
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        fontSize: '0.75rem',
                        letterSpacing: '0.05em',
                    },
                },
            },
            MuiChip: {
                styleOverrides: {
                    root: { fontWeight: 600, borderRadius: 8 },
                },
            },
            MuiTextField: {
                styleOverrides: {
                    root: { '& .MuiOutlinedInput-root': { borderRadius: 10 } },
                },
            },
        },
    });

export default getTheme;
