import { useState, useEffect, useRef } from 'react';
import { Box, Typography, Grid, Skeleton } from '@mui/material';
import {
    MeetingRoom, School, Wifi, WifiOff, CheckCircle, Schedule,
} from '@mui/icons-material';
import api from '../api/axios';
import StatCard from '../components/StatCard';
import HallStatusCard from '../components/HallStatusCard';

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [halls, setHalls] = useState([]);
    const [loading, setLoading] = useState(true);
    const wsRef = useRef(null);

    const fetchData = async () => {
        try {
            const [statsRes, hallsRes] = await Promise.all([
                api.get('/exams/stats'),
                api.get('/halls'),
            ]);
            setStats(statsRes.data.data);
            setHalls(hallsRes.data.data);
        } catch (err) {
            console.error('Failed to fetch dashboard data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();

        // WebSocket connection
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws`;

        try {
            wsRef.current = new WebSocket(wsUrl);

            wsRef.current.onmessage = (event) => {
                const data = JSON.parse(event.data);

                if (data.type === 'exam_update' || data.type === 'timer_update') {
                    fetchData();
                }

                if (data.type === 'device_status' || data.type === 'hall_update') {
                    fetchData();
                }
            };

            wsRef.current.onerror = () => { };
            wsRef.current.onclose = () => {
                // Reconnect after 3 seconds
                setTimeout(() => {
                    if (wsRef.current?.readyState === WebSocket.CLOSED) {
                        fetchData();
                    }
                }, 3000);
            };
        } catch (e) { }

        // Poll every 30 seconds as a fallback
        const interval = setInterval(fetchData, 30000);

        return () => {
            clearInterval(interval);
            wsRef.current?.close();
        };
    }, []);

    // Match running exams to halls
    const getExamForHall = (hallId) => {
        return stats?.runningExams?.find((e) =>
            (e.hall?._id || e.hall) === hallId
        ) || null;
    };

    if (loading) {
        return (
            <Box>
                <Typography variant="h5" sx={{ mb: 3 }}>Dashboard</Typography>
                <Grid container spacing={3}>
                    {[1, 2, 3, 4].map((i) => (
                        <Grid item xs={12} sm={6} md={3} key={i}>
                            <Skeleton variant="rounded" height={130} sx={{ borderRadius: 3 }} />
                        </Grid>
                    ))}
                </Grid>
            </Box>
        );
    }

    return (
        <Box>
            <Box sx={{ mb: 4 }}>
                <Typography variant="h5" sx={{ mb: 0.5 }}>Dashboard</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Real-time overview of all exam halls and sessions
                </Typography>
            </Box>

            {/* KPI Cards */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Total Halls"
                        value={stats?.totalHalls || 0}
                        icon={<MeetingRoom />}
                        color="primary"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Active Exams"
                        value={stats?.activeExams || 0}
                        icon={<School />}
                        color="success"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Devices Online"
                        value={stats?.onlineHalls || 0}
                        icon={<Wifi />}
                        color="info"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Completed Today"
                        value={stats?.completedToday || 0}
                        icon={<CheckCircle />}
                        color="secondary"
                    />
                </Grid>
            </Grid>

            {/* Running Exams Section */}
            {stats?.runningExams?.length > 0 && (
                <Box sx={{ mb: 4 }}>
                    <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Schedule sx={{ color: 'success.main' }} /> Active Exam Sessions
                    </Typography>
                    <Grid container spacing={2}>
                        {stats.runningExams.map((exam) => (
                            <Grid item xs={12} sm={6} md={4} key={exam._id}>
                                <HallStatusCard
                                    hall={exam.hall || { name: 'Unknown', status: 'offline' }}
                                    exam={exam}
                                />
                            </Grid>
                        ))}
                    </Grid>
                </Box>
            )}

            {/* All Halls */}
            <Box>
                <Typography variant="h6" sx={{ mb: 2 }}>All Exam Halls</Typography>
                <Grid container spacing={2}>
                    {halls.map((hall) => (
                        <Grid item xs={12} sm={6} md={4} lg={3} key={hall._id}>
                            <HallStatusCard hall={hall} exam={getExamForHall(hall._id)} />
                        </Grid>
                    ))}
                    {halls.length === 0 && (
                        <Grid item xs={12}>
                            <Box
                                sx={{
                                    p: 6, textAlign: 'center', borderRadius: 3,
                                    border: '2px dashed', borderColor: 'divider',
                                }}
                            >
                                <MeetingRoom sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                                <Typography variant="h6" sx={{ color: 'text.secondary' }}>
                                    No halls added yet
                                </Typography>
                                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                    Go to the Halls page to add your first exam hall
                                </Typography>
                            </Box>
                        </Grid>
                    )}
                </Grid>
            </Box>
        </Box>
    );
};

export default Dashboard;
