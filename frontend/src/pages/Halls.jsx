import { useState, useEffect } from 'react';
import {
    Box, Typography, Button, Card, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, Chip, IconButton, Dialog, DialogTitle, DialogContent,
    DialogActions, TextField, Alert, CircularProgress,
} from '@mui/material';
import { Add, Edit, Delete, Wifi, WifiOff } from '@mui/icons-material';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Halls = () => {
    const { isSuperAdmin } = useAuth();
    const [halls, setHalls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingHall, setEditingHall] = useState(null);
    const [error, setError] = useState('');
    const [form, setForm] = useState({ name: '', location: '', capacity: 0, deviceId: '' });
    const [logsDialog, setLogsDialog] = useState({ open: false, hall: null, logs: [] });

    const fetchHalls = async () => {
        try {
            const res = await api.get('/halls');
            setHalls(res.data.data);
        } catch (err) {
            setError('Failed to load halls');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHalls();
    }, []);

    const handleOpenDialog = (hall = null) => {
        if (hall) {
            setEditingHall(hall);
            setForm({ name: hall.name, location: hall.location || '', capacity: hall.capacity || 0, deviceId: hall.deviceId || '' });
        } else {
            setEditingHall(null);
            setForm({ name: '', location: '', capacity: 0, deviceId: '' });
        }
        setDialogOpen(true);
    };

    const handleSubmit = async () => {
        try {
            setError('');
            if (editingHall) {
                await api.put(`/halls/${editingHall._id}`, form);
            } else {
                await api.post('/halls', form);
            }
            setDialogOpen(false);
            fetchHalls();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save hall');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this hall?')) return;
        try {
            await api.delete(`/halls/${id}`);
            fetchHalls();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to delete hall');
        }
    };

    const handleViewLogs = async (hall) => {
        try {
            const res = await api.get(`/halls/${hall._id}/logs`);
            setLogsDialog({ open: true, hall, logs: res.data.data });
        } catch (err) {
            setError('Failed to load connection logs');
        }
    };

    return (
        <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
                <Box>
                    <Typography variant="h5">Hall Management</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        Manage exam halls and IoT device assignments
                    </Typography>
                </Box>
                {isSuperAdmin && (
                    <Button variant="contained" startIcon={<Add />} onClick={() => handleOpenDialog()}>
                        Add Hall
                    </Button>
                )}
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

            <Card>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Hall Name</TableCell>
                                <TableCell>Location</TableCell>
                                <TableCell>Capacity</TableCell>
                                <TableCell>Device ID</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Last Heartbeat</TableCell>
                                <TableCell align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                                        <CircularProgress />
                                    </TableCell>
                                </TableRow>
                            ) : halls.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                        No halls added yet
                                    </TableCell>
                                </TableRow>
                            ) : (
                                halls.map((hall) => (
                                    <TableRow key={hall._id} hover>
                                        <TableCell sx={{ fontWeight: 500 }}>{hall.name}</TableCell>
                                        <TableCell>{hall.location || '—'}</TableCell>
                                        <TableCell>{hall.capacity || '—'}</TableCell>
                                        <TableCell>
                                            <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                                                {hall.deviceId || 'Not assigned'}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                icon={hall.status === 'online' ? <Wifi sx={{ fontSize: 14 }} /> : <WifiOff sx={{ fontSize: 14 }} />}
                                                label={hall.status}
                                                size="small"
                                                color={hall.status === 'online' ? 'success' : 'error'}
                                                variant={hall.status === 'online' ? 'filled' : 'outlined'}
                                                sx={{ textTransform: 'capitalize' }}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            {hall.lastHeartbeat
                                                ? new Date(hall.lastHeartbeat).toLocaleString()
                                                : 'Never'}
                                        </TableCell>
                                        <TableCell align="right">
                                            <Button size="small" onClick={() => handleViewLogs(hall)}>
                                                Logs
                                            </Button>
                                            {isSuperAdmin && (
                                                <>
                                                    <IconButton size="small" onClick={() => handleOpenDialog(hall)}>
                                                        <Edit fontSize="small" />
                                                    </IconButton>
                                                    <IconButton size="small" color="error" onClick={() => handleDelete(hall._id)}>
                                                        <Delete fontSize="small" />
                                                    </IconButton>
                                                </>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Card>

            {/* Create/Edit Dialog */}
            <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>{editingHall ? 'Edit Hall' : 'Add New Hall'}</DialogTitle>
                <DialogContent sx={{ pt: '16px !important' }}>
                    <TextField
                        fullWidth label="Hall Name" margin="normal" required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                    <TextField
                        fullWidth label="Location" margin="normal"
                        value={form.location}
                        onChange={(e) => setForm({ ...form, location: e.target.value })}
                        placeholder="e.g., Building A, Floor 2"
                    />
                    <TextField
                        fullWidth label="Capacity" type="number" margin="normal"
                        value={form.capacity}
                        onChange={(e) => setForm({ ...form, capacity: parseInt(e.target.value) || 0 })}
                        inputProps={{ min: 0 }}
                    />
                    <TextField
                        fullWidth label="IoT Device ID" margin="normal"
                        value={form.deviceId}
                        onChange={(e) => setForm({ ...form, deviceId: e.target.value })}
                        placeholder="e.g., ESP32-001"
                        helperText="The unique identifier of the ESP32 device installed in this hall"
                    />
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleSubmit}>
                        {editingHall ? 'Update' : 'Add Hall'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Connection Logs Dialog */}
            <Dialog open={logsDialog.open} onClose={() => setLogsDialog({ open: false, hall: null, logs: [] })} maxWidth="md" fullWidth>
                <DialogTitle>Connection Logs — {logsDialog.hall?.name}</DialogTitle>
                <DialogContent>
                    <TableContainer>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Time</TableCell>
                                    <TableCell>Status</TableCell>
                                    <TableCell>Message</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {logsDialog.logs.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={3} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                                            No connection logs yet
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    logsDialog.logs.map((log, i) => (
                                        <TableRow key={i}>
                                            <TableCell>{new Date(log.timestamp).toLocaleString()}</TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={log.status}
                                                    size="small"
                                                    color={log.status === 'connected' ? 'success' : 'error'}
                                                    sx={{ textTransform: 'capitalize' }}
                                                />
                                            </TableCell>
                                            <TableCell>{log.message}</TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setLogsDialog({ open: false, hall: null, logs: [] })}>
                        Close
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default Halls;
