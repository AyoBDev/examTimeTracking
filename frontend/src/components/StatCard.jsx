import { Card, CardContent, Box, Typography, useTheme } from '@mui/material';

const StatCard = ({ title, value, icon, color = 'primary', trend = null }) => {
    const theme = useTheme();

    const colorMap = {
        primary: theme.palette.primary.main,
        success: theme.palette.success.main,
        warning: theme.palette.warning.main,
        error: theme.palette.error.main,
        info: theme.palette.info.main,
        secondary: theme.palette.secondary.main,
    };

    const bgAlpha = theme.palette.mode === 'dark' ? '1A' : '14';
    const mainColor = colorMap[color] || colorMap.primary;

    return (
        <Card
            sx={{
                position: 'relative',
                overflow: 'hidden',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: `0 8px 24px ${mainColor}22`,
                },
            }}
        >
            <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                    <Box>
                        <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 1 }}>
                            {title}
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 800, color: mainColor }}>
                            {value}
                        </Typography>
                        {trend !== null && (
                            <Typography
                                variant="caption"
                                sx={{
                                    mt: 0.5,
                                    display: 'inline-block',
                                    color: trend >= 0 ? 'success.main' : 'error.main',
                                    fontWeight: 600,
                                }}
                            >
                                {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% from last week
                            </Typography>
                        )}
                    </Box>
                    <Box
                        sx={{
                            width: 52, height: 52, borderRadius: 3,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            backgroundColor: `${mainColor}${bgAlpha}`,
                            color: mainColor,
                        }}
                    >
                        {icon}
                    </Box>
                </Box>
            </CardContent>
            {/* Accent bar */}
            <Box
                sx={{
                    position: 'absolute', bottom: 0, left: 0, right: 0, height: 3,
                    background: `linear-gradient(90deg, ${mainColor}, transparent)`,
                }}
            />
        </Card>
    );
};

export default StatCard;
