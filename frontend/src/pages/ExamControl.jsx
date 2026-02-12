import { useState, useEffect, useRef } from 'react';
import {
    Box, Typography, Grid, Card, CardContent, Button, TextField, Alert,
    Dialog, DialogTitle, DialogContent, DialogActions, Chip, Divider,
    useTheme,
} from '@mui/material';
import {
    PlayArrow, Pause, Stop, PlayCircle, Campaign, Refresh,
} from '@mui/icons-material';
import api from '../api/axios';
import CountdownTimer from '../components/CountdownTimer';
import { useAuth } from '../context/AuthContext';

const ExamControl = () => {
    const theme = useTheme();
    const { isSuperAdmin } = useAuth();
    const [exams, setExams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [broadcastOpen, setBroadcastOpen] = useState(false);
    const [broadcastMsg, setBroadcastMsg] = useState('');
    const [actionLoading, setActionLoading] = useState({});
    const wsRef = useRef(null);

    const fetchExams = async () => {
        try {
            const res = await api.get('/exams', {
                params: { status: '' },
            });
            // Show running, paused, and scheduled exams
            const active = res.data.data.filter((e) =>
                ['running', 'paused', 'scheduled'].includes(e.status)
            );
            setExams(active);
        } catch (err) {
            setError('Failed to fetch exams');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchExams();

        // WebSocket for real-time updates
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws`;

        try {
            wsRef.current = new WebSocket(wsUrl);
            wsRef.current.onmessage = (event) => {
                const data = JSON.parse(event.data);
                if (data.type === 'exam_update') fetchExams();
            };
        } catch (e) { }

        const interval = setInterval(fetchExams, 15000);
        return () => {
            clearInterval(interval);
            wsRef.current?.close();
        };
    }, []);

    const handleAction = async (examId, action) => {
        setActionLoading((prev) => ({ ...prev, [examId]: action }));
        setError('');
        setSuccess('');

        try {
            await api.post(`/exams/${examId}/${action}`);
            setSuccess(`Exam ${action}${action.endsWith('e') ? 'd' : 'ed'} successfully`);
            fetchExams();
        } catch (err) {
            setError(err.response?.data?.message || `Failed to ${action} exam`);
        } finally {
            setActionLoading((prev) => ({ ...prev, [examId]: null }));
        }
    };

    const handleBroadcast = async () => {
        if (!broadcastMsg.trim()) return;
        try {
            await api.post('/exams/broadcast', { message: broadcastMsg });
            setSuccess('Alert broadcasted to all online devices');
            setBroadcastOpen(false);
            setBroadcastMsg('');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to broadcast');
        }
    };

    const statusColors = {
        scheduled: 'info',
        running: 'success',
        paused: 'warning',
    };

    return (
        <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
                <Box>
                    <Typography variant="h5">Exam Control Center</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        Real-time exam session management and device control
                    </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button variant="outlined" startIcon={<Refresh />} onClick={fetchExams}>
                        Refresh
                    </Button>
                    {isSuperAdmin && (
                        <Button
                            variant="contained" color="warning" startIcon={<Campaign />}
                            onClick={() => setBroadcastOpen(true)}
                        >
                            Broadcast Alert
                        </Button>
                    )}
                </Box>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
            {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

            <Grid container spacing={3}>
                {exams.map((exam) => (
                    <Grid item xs={12} md={6} lg={4} key={exam._id}>
                        <Card
                            sx={{
                                border: exam.status === 'running'
                                    ? `2px solid ${theme.palette.success.main}`
                                    : exam.status === 'paused'
                                        ? `2px solid ${theme.palette.warning.main}`
                                        : undefined,
                            }}
                        >
                            <CardContent sx={{ p: 3 }}>
                                {/* Header */}
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                                    <Box>
                                        <Typography variant="h6" sx={{ lineHeight: 1.2 }}>
                                            {exam.courseName}
                                        </Typography>
                                        {exam.courseCode && (
                                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                                {exam.courseCode}
                                            </Typography>
                                        )}
                                    </Box>
                                    <Chip
                                        label={exam.status}
                                        color={statusColors[exam.status] || 'default'}
                                        size="small"
                                        sx={{ textTransform: 'capitalize' }}
                                    />
                                </Box>

                                {/* Hall info */}
                                <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                                    📍 {exam.hall?.name || 'Unknown Hall'}
                                    {exam.hall?.deviceId && ` • Device: ${exam.hall.deviceId}`}
                                </Typography>

                                {/* Countdown */}
                                <Box
                                    sx={{
                                        p: 2, borderRadius: 2, mb: 2, textAlign: 'center',
                                        backgroundColor: theme.palette.mode === 'dark'
                                            ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                                    }}
                                >
                                    {exam.status === 'scheduled' ? (
                                        <Box>
                                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                                Scheduled for
                                            </Typography>
                                            <Typography variant="h6">
                                                {new Date(exam.scheduledStart).toLocaleString()}
                                            </Typography>
                                            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                                                Duration: {exam.duration} minutes
                                            </Typography>
                                        </Box>
                                    ) : (
                                        <Box>
                                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                                Time Remaining
                                            </Typography>
                                            <CountdownTimer
                                                remainingSeconds={exam.remainingTime}
                                                status={exam.status}
                                                size="large"
                                            />
                                        </Box>
                                    )}
                                </Box>

                                <Divider sx={{ mb: 2 }} />

                                {/* Control Buttons */}
                                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                    {exam.status === 'scheduled' && (
                                        <Button
                                            variant="contained" color="success" startIcon={<PlayArrow />}
                                            onClick={() => handleAction(exam._id, 'start')}
                                            disabled={!!actionLoading[exam._id]}
                                            fullWidth
                                        >
                                            Start Exam
                                        </Button>
                                    )}
                                    {exam.status === 'running' && (
                                        <>
                                            <Button
                                                variant="contained" color="warning" startIcon={<Pause />}
                                                onClick={() => handleAction(exam._id, 'pause')}
                                                disabled={!!actionLoading[exam._id]}
                                                sx={{ flex: 1 }}
                                            >
                                                Pause
                                            </Button>
                                            <Button
                                                variant="contained" color="error" startIcon={<Stop />}
                                                onClick={() => handleAction(exam._id, 'end')}
                                                disabled={!!actionLoading[exam._id]}
                                                sx={{ flex: 1 }}
                                            >
                                                End
                                            </Button>
                                        </>
                                    )}
                                    {exam.status === 'paused' && (
                                        <>
                                            <Button
                                                variant="contained" color="success" startIcon={<PlayCircle />}
                                                onClick={() => handleAction(exam._id, 'resume')}
                                                disabled={!!actionLoading[exam._id]}
                                                sx={{ flex: 1 }}
                                            >
                                                Resume
                                            </Button>
                                            <Button
                                                variant="contained" color="error" startIcon={<Stop />}
                                                onClick={() => handleAction(exam._id, 'end')}
                                                disabled={!!actionLoading[exam._id]}
                                                sx={{ flex: 1 }}
                                            >
                                                End
                                            </Button>
                                        </>
                                    )}
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>
                ))}

                {!loading && exams.length === 0 && (
                    <Grid item xs={12}>
                        <Box sx={{ p: 6, textAlign: 'center', borderRadius: 3, border: '2px dashed', borderColor: 'divider' }}>
                            <PlayCircle sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                            <Typography variant="h6" sx={{ color: 'text.secondary' }}>
                                No active or scheduled exams
                            </Typography>
                            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                Schedule an exam from the Exams page to control it here
                            </Typography>
                        </Box>
                    </Grid>
                )}
            </Grid>

            {/* Broadcast Dialog */}
            <Dialog open={broadcastOpen} onClose={() => setBroadcastOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>📢 Broadcast Alert to All Halls</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                        This message will be sent to all online IoT devices via MQTT.
                    </Typography>
                    <TextField
                        fullWidth multiline rows={3} label="Alert Message"
                        placeholder="Enter the alert message..."
                        value={broadcastMsg}
                        onChange={(e) => setBroadcastMsg(e.target.value)}
                    />
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setBroadcastOpen(false)}>Cancel</Button>
                    <Button variant="contained" color="warning" onClick={handleBroadcast}>
                        Send Broadcast
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default ExamControl;
