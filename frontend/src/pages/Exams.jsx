import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box, Typography, Button, Card, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, Chip, IconButton, Dialog, DialogTitle, DialogContent,
    DialogActions, TextField, MenuItem, Alert, CircularProgress,
} from '@mui/material';
import { Add, Edit, Delete, Search } from '@mui/icons-material';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Exams = () => {
    const navigate = useNavigate();
    const { isSuperAdmin } = useAuth();
    const [exams, setExams] = useState([]);
    const [halls, setHalls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingExam, setEditingExam] = useState(null);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [error, setError] = useState('');
    const [form, setForm] = useState({
        courseName: '', courseCode: '', duration: 60, hall: '', scheduledStart: '',
    });

    const fetchExams = async () => {
        try {
            const params = {};
            if (statusFilter) params.status = statusFilter;
            const [examsRes, hallsRes] = await Promise.all([
                api.get('/exams', { params }),
                api.get('/halls'),
            ]);
            setExams(examsRes.data.data);
            setHalls(hallsRes.data.data);
        } catch (err) {
            setError('Failed to load exams');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchExams();
    }, [statusFilter]);

    const handleOpenDialog = (exam = null) => {
        if (exam) {
            setEditingExam(exam);
            setForm({
                courseName: exam.courseName,
                courseCode: exam.courseCode || '',
                duration: exam.duration,
                hall: exam.hall?._id || exam.hall,
                scheduledStart: new Date(exam.scheduledStart).toISOString().slice(0, 16),
            });
        } else {
            setEditingExam(null);
            setForm({ courseName: '', courseCode: '', duration: 60, hall: '', scheduledStart: '' });
        }
        setDialogOpen(true);
    };

    const handleSubmit = async () => {
        try {
            setError('');
            if (editingExam) {
                await api.put(`/exams/${editingExam._id}`, form);
            } else {
                await api.post('/exams', form);
            }
            setDialogOpen(false);
            fetchExams();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save exam');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this exam?')) return;
        try {
            await api.delete(`/exams/${id}`);
            fetchExams();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to delete exam');
        }
    };

    const statusColors = {
        scheduled: 'info',
        running: 'success',
        paused: 'warning',
        completed: 'default',
        cancelled: 'error',
    };

    const filteredExams = exams.filter((exam) => {
        if (!search) return true;
        return (
            exam.courseName.toLowerCase().includes(search.toLowerCase()) ||
            exam.courseCode?.toLowerCase().includes(search.toLowerCase()) ||
            exam.hall?.name?.toLowerCase().includes(search.toLowerCase())
        );
    });

    return (
        <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
                <Box>
                    <Typography variant="h5">Exam Sessions</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        Schedule and manage examination sessions
                    </Typography>
                </Box>
                <Button variant="contained" startIcon={<Add />} onClick={() => handleOpenDialog()}>
                    New Exam
                </Button>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

            {/* Filters */}
            <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
                <TextField
                    size="small" placeholder="Search exams..."
                    value={search} onChange={(e) => setSearch(e.target.value)}
                    InputProps={{ startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} /> }}
                    sx={{ minWidth: 250 }}
                />
                <TextField
                    size="small" select label="Status" value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    sx={{ minWidth: 150 }}
                >
                    <MenuItem value="">All</MenuItem>
                    <MenuItem value="scheduled">Scheduled</MenuItem>
                    <MenuItem value="running">Running</MenuItem>
                    <MenuItem value="paused">Paused</MenuItem>
                    <MenuItem value="completed">Completed</MenuItem>
                    <MenuItem value="cancelled">Cancelled</MenuItem>
                </TextField>
            </Box>

            {/* Table */}
            <Card>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Course</TableCell>
                                <TableCell>Code</TableCell>
                                <TableCell>Hall</TableCell>
                                <TableCell>Duration</TableCell>
                                <TableCell>Scheduled Start</TableCell>
                                <TableCell>Status</TableCell>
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
                            ) : filteredExams.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                        No exams found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredExams.map((exam) => (
                                    <TableRow key={exam._id} hover>
                                        <TableCell sx={{ fontWeight: 500 }}>{exam.courseName}</TableCell>
                                        <TableCell>{exam.courseCode || '—'}</TableCell>
                                        <TableCell>{exam.hall?.name || 'N/A'}</TableCell>
                                        <TableCell>{exam.duration} min</TableCell>
                                        <TableCell>
                                            {new Date(exam.scheduledStart).toLocaleString()}
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={exam.status}
                                                color={statusColors[exam.status] || 'default'}
                                                size="small"
                                                sx={{ textTransform: 'capitalize' }}
                                            />
                                        </TableCell>
                                        <TableCell align="right">
                                            {exam.status === 'scheduled' && (
                                                <IconButton size="small" onClick={() => handleOpenDialog(exam)}>
                                                    <Edit fontSize="small" />
                                                </IconButton>
                                            )}
                                            {isSuperAdmin && !['running'].includes(exam.status) && (
                                                <IconButton size="small" color="error" onClick={() => handleDelete(exam._id)}>
                                                    <Delete fontSize="small" />
                                                </IconButton>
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
                <DialogTitle>{editingExam ? 'Edit Exam' : 'Schedule New Exam'}</DialogTitle>
                <DialogContent sx={{ pt: '16px !important' }}>
                    <TextField
                        fullWidth label="Course Name" margin="normal" required
                        value={form.courseName}
                        onChange={(e) => setForm({ ...form, courseName: e.target.value })}
                    />
                    <TextField
                        fullWidth label="Course Code" margin="normal"
                        value={form.courseCode}
                        onChange={(e) => setForm({ ...form, courseCode: e.target.value })}
                    />
                    <TextField
                        fullWidth label="Duration (minutes)" type="number" margin="normal" required
                        value={form.duration}
                        onChange={(e) => setForm({ ...form, duration: parseInt(e.target.value) || 0 })}
                        inputProps={{ min: 1, max: 600 }}
                    />
                    <TextField
                        fullWidth select label="Exam Hall" margin="normal" required
                        value={form.hall}
                        onChange={(e) => setForm({ ...form, hall: e.target.value })}
                    >
                        {halls.map((hall) => (
                            <MenuItem key={hall._id} value={hall._id}>
                                {hall.name} {hall.location ? `(${hall.location})` : ''}
                            </MenuItem>
                        ))}
                    </TextField>
                    <TextField
                        fullWidth label="Scheduled Start" type="datetime-local" margin="normal" required
                        value={form.scheduledStart}
                        onChange={(e) => setForm({ ...form, scheduledStart: e.target.value })}
                        InputLabelProps={{ shrink: true }}
                    />
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleSubmit}>
                        {editingExam ? 'Update' : 'Schedule'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default Exams;
