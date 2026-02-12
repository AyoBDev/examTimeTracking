import { Card, CardContent, Box, Typography, Chip, useTheme } from '@mui/material';
import { Wifi, WifiOff, MeetingRoom } from '@mui/icons-material';
import CountdownTimer from './CountdownTimer';

const HallStatusCard = ({ hall, exam = null }) => {
    const theme = useTheme();
    const isOnline = hall.status === 'online';

    return (
        <Card
            sx={{
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: theme.palette.mode === 'dark'
                        ? '0 8px 32px rgba(0,0,0,0.4)'
                        : '0 8px 24px rgba(0,0,0,0.1)',
                },
            }}
        >
            <CardContent sx={{ p: 2.5 }}>
                {/* Header */}
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Box
                            sx={{
                                width: 40, height: 40, borderRadius: 2,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                backgroundColor: isOnline
                                    ? `${theme.palette.success.main}1A`
                                    : `${theme.palette.error.main}1A`,
                            }}
                        >
                            <MeetingRoom sx={{ color: isOnline ? 'success.main' : 'error.main', fontSize: 20 }} />
                        </Box>
                        <Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
                                {hall.name}
                            </Typography>
                            {hall.location && (
                                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                    {hall.location}
                                </Typography>
                            )}
                        </Box>
                    </Box>
                    <Chip
                        icon={isOnline ? <Wifi sx={{ fontSize: 14 }} /> : <WifiOff sx={{ fontSize: 14 }} />}
                        label={isOnline ? 'Online' : 'Offline'}
                        size="small"
                        color={isOnline ? 'success' : 'error'}
                        variant={isOnline ? 'filled' : 'outlined'}
                        sx={{ fontSize: '0.7rem' }}
                    />
                </Box>

                {/* Exam status */}
                {exam ? (
                    <Box
                        sx={{
                            p: 1.5, borderRadius: 2,
                            backgroundColor: theme.palette.mode === 'dark'
                                ? 'rgba(108, 159, 255, 0.08)'
                                : 'rgba(21, 101, 192, 0.04)',
                        }}
                    >
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                            {exam.courseName}
                        </Typography>
                        <Box sx={{ mt: 0.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <CountdownTimer
                                remainingSeconds={exam.remainingTime}
                                status={exam.status}
                                size="small"
                            />
                            <Chip
                                label={exam.status}
                                size="small"
                                color={
                                    exam.status === 'running' ? 'success'
                                        : exam.status === 'paused' ? 'warning'
                                            : 'default'
                                }
                                sx={{ fontSize: '0.65rem', textTransform: 'capitalize' }}
                            />
                        </Box>
                    </Box>
                ) : (
                    <Box
                        sx={{
                            p: 1.5, borderRadius: 2,
                            backgroundColor: theme.palette.mode === 'dark'
                                ? 'rgba(255,255,255,0.02)'
                                : 'rgba(0,0,0,0.02)',
                            textAlign: 'center',
                        }}
                    >
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            No active exam
                        </Typography>
                    </Box>
                )}

                {/* Device info */}
                {hall.deviceId && (
                    <Box sx={{ mt: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            Device: {hall.deviceId}
                        </Typography>
                        {hall.lastHeartbeat && (
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                Last seen: {new Date(hall.lastHeartbeat).toLocaleTimeString()}
                            </Typography>
                        )}
                    </Box>
                )}
            </CardContent>
        </Card>
    );
};

export default HallStatusCard;
