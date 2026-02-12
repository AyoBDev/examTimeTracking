import { useState, useEffect } from 'react';
import {
    Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, Chip, TextField, MenuItem, Button, Alert,
    CircularProgress, Pagination,
} from '@mui/material';
import { Download, FilterAlt } from '@mui/icons-material';
import api from '../api/axios';

const Logs = () => {
    const [logs, setLogs] = useState([]);
    const [halls, setHalls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [filters, setFilters] = useState({
        hall: '', type: '', from: '', to: '', course: '',
    });

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const params = { page, limit: 30 };
            if (filters.hall) params.hall = filters.hall;
            if (filters.type) params.type = filters.type;
            if (filters.from) params.from = filters.from;
            if (filters.to) params.to = filters.to;
            if (filters.course) params.course = filters.course;

            const res = await api.get('/logs', { params });
            setLogs(res.data.data);
            setTotalPages(res.data.pages || 1);
        } catch (err) {
            setError('Failed to load logs');
        } finally {
            setLoading(false);
        }
    };

    const fetchHalls = async () => {
        try {
            const res = await api.get('/halls');
            setHalls(res.data.data);
        } catch (err) { }
    };

    useEffect(() => {
        fetchHalls();
    }, []);

    useEffect(() => {
        fetchLogs();
    }, [page, filters]);

    const handleExport = async () => {
        try {
            const params = {};
            if (filters.hall) params.hall = filters.hall;
            if (filters.type) params.type = filters.type;
            if (filters.from) params.from = filters.from;
            if (filters.to) params.to = filters.to;
            if (filters.course) params.course = filters.course;

            const token = localStorage.getItem('token');
            const queryString = new URLSearchParams(params).toString();
            const url = `/api/logs/export${queryString ? `?${queryString}` : ''}`;

            const res = await fetch(url, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!res.ok) throw new Error('Export failed');

            const blob = await res.blob();
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `exam-logs-${Date.now()}.csv`;
            link.click();
            URL.revokeObjectURL(link.href);
        } catch (err) {
            setError('Failed to export logs');
        }
    };

    const typeColors = {
        exam_start: 'success',
        exam_end: 'default',
        exam_pause: 'warning',
        exam_resume: 'info',
        device_online: 'success',
        device_offline: 'error',
        network_interruption: 'error',
        command_sent: 'info',
        command_ack: 'info',
        alert_broadcast: 'warning',
        system: 'default',
    };

    const logTypes = [
        'exam_start', 'exam_end', 'exam_pause', 'exam_resume',
        'device_online', 'device_offline', 'network_interruption',
        'command_sent', 'command_ack', 'alert_broadcast', 'system',
    ];

    return (
        <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
                <Box>
                    <Typography variant="h5">Logs & Reports</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        System event logs with filtering and CSV export
                    </Typography>
                </Box>
                <Button variant="contained" startIcon={<Download />} onClick={handleExport}>
                    Export CSV
                </Button>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

            {/* Filters */}
            <Card sx={{ p: 2, mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <FilterAlt sx={{ color: 'text.secondary' }} />
                    <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>Filters</Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                    <TextField
                        size="small" select label="Hall"
                        value={filters.hall}
                        onChange={(e) => { setFilters({ ...filters, hall: e.target.value }); setPage(1); }}
                        sx={{ minWidth: 150 }}
                    >
                        <MenuItem value="">All Halls</MenuItem>
                        {halls.map((hall) => (
                            <MenuItem key={hall._id} value={hall._id}>{hall.name}</MenuItem>
                        ))}
                    </TextField>
                    <TextField
                        size="small" select label="Event Type"
                        value={filters.type}
                        onChange={(e) => { setFilters({ ...filters, type: e.target.value }); setPage(1); }}
                        sx={{ minWidth: 170 }}
                    >
                        <MenuItem value="">All Types</MenuItem>
                        {logTypes.map((t) => (
                            <MenuItem key={t} value={t}>{t.replace(/_/g, ' ')}</MenuItem>
                        ))}
                    </TextField>
                    <TextField
                        size="small" label="Course" placeholder="Search course..."
                        value={filters.course}
                        onChange={(e) => { setFilters({ ...filters, course: e.target.value }); setPage(1); }}
                        sx={{ minWidth: 150 }}
                    />
                    <TextField
                        size="small" label="From" type="date"
                        value={filters.from}
                        onChange={(e) => { setFilters({ ...filters, from: e.target.value }); setPage(1); }}
                        InputLabelProps={{ shrink: true }}
                    />
                    <TextField
                        size="small" label="To" type="date"
                        value={filters.to}
                        onChange={(e) => { setFilters({ ...filters, to: e.target.value }); setPage(1); }}
                        InputLabelProps={{ shrink: true }}
                    />
                    <Button
                        variant="text" size="small"
                        onClick={() => { setFilters({ hall: '', type: '', from: '', to: '', course: '' }); setPage(1); }}
                    >
                        Clear
                    </Button>
                </Box>
            </Card>

            {/* Logs Table */}
            <Card>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Timestamp</TableCell>
                                <TableCell>Type</TableCell>
                                <TableCell>Hall</TableCell>
                                <TableCell>Course</TableCell>
                                <TableCell>Message</TableCell>
                                <TableCell>User</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                                        <CircularProgress />
                                    </TableCell>
                                </TableRow>
                            ) : logs.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                        No logs found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                logs.map((log) => (
                                    <TableRow key={log._id} hover>
                                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {new Date(log.createdAt).toLocaleString()}
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={log.type.replace(/_/g, ' ')}
                                                color={typeColors[log.type] || 'default'}
                                                size="small"
                                                variant="outlined"
                                                sx={{ textTransform: 'capitalize', fontSize: '0.7rem' }}
                                            />
                                        </TableCell>
                                        <TableCell>{log.hall?.name || '—'}</TableCell>
                                        <TableCell>{log.exam?.courseName || '—'}</TableCell>
                                        <TableCell sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {log.message}
                                        </TableCell>
                                        <TableCell>{log.user?.username || 'System'}</TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                {totalPages > 1 && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
                        <Pagination
                            count={totalPages}
                            page={page}
                            onChange={(_, v) => setPage(v)}
                            color="primary"
                        />
                    </Box>
                )}
            </Card>
        </Box>
    );
};

export default Logs;
