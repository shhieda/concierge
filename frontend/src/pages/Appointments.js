import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import { 
  Calendar as CalendarIcon, 
  Plus, 
  Clock, 
  User, 
  Phone,
  X,
  Check,
  Trash2
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Calendar } from '../components/ui/calendar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import { ScrollArea } from '../components/ui/scroll-area';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const ChannelBadge = ({ channel }) => {
  const styles = {
    whatsapp: 'badge-whatsapp',
    instagram: 'badge-instagram',
    manual: 'bg-zinc-500/10 text-zinc-400 border border-zinc-500/20'
  };
  
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[channel] || styles.manual}`}>
      {channel.charAt(0).toUpperCase() + channel.slice(1)}
    </span>
  );
};

const StatusBadge = ({ status }) => {
  const styles = {
    confirmed: 'badge-success',
    pending: 'badge-warning',
    cancelled: 'badge-error',
    completed: 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
  };
  
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] || 'badge-warning'}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

const AppointmentCard = ({ appointment, onCancel, onComplete }) => {
  const scheduledDate = new Date(appointment.scheduled_at);
  
  return (
    <div className="bg-[#18181B] border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-colors">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-violet-500/10 flex items-center justify-center">
            <User className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-zinc-100">{appointment.customer_name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <Phone className="w-3 h-3 text-zinc-500" />
              <span className="text-xs text-zinc-500">{appointment.customer_phone}</span>
            </div>
          </div>
        </div>
        <StatusBadge status={appointment.status} />
      </div>
      
      <div className="mt-4 space-y-2">
        <div className="flex items-center gap-2 text-sm">
          <CalendarIcon className="w-4 h-4 text-zinc-500" />
          <span className="text-zinc-300">{format(scheduledDate, 'EEEE, MMMM d, yyyy')}</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Clock className="w-4 h-4 text-zinc-500" />
          <span className="text-zinc-300">{format(scheduledDate, 'h:mm a')}</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-zinc-500">Service:</span>
          <span className="text-zinc-300">{appointment.service}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-500">Channel:</span>
          <ChannelBadge channel={appointment.channel} />
        </div>
      </div>
      
      {appointment.notes && (
        <p className="mt-3 text-xs text-zinc-500 bg-zinc-900/50 rounded-lg p-2">
          Note: {appointment.notes}
        </p>
      )}
      
      {appointment.status === 'confirmed' && (
        <div className="mt-4 flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onComplete(appointment.id)}
            className="flex-1 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/10"
            data-testid={`complete-appointment-${appointment.id}`}
          >
            <Check className="w-4 h-4 mr-1" />
            Complete
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onCancel(appointment.id)}
            className="flex-1 border-red-500/20 text-red-400 hover:bg-red-500/10"
            data-testid={`cancel-appointment-${appointment.id}`}
          >
            <X className="w-4 h-4 mr-1" />
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
};

const NewAppointmentDialog = ({ open, onOpenChange, onSubmit }) => {
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState('10:00');
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    service: '',
    channel: 'manual',
    notes: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const scheduledAt = new Date(date);
    const [hours, minutes] = time.split(':');
    scheduledAt.setHours(parseInt(hours), parseInt(minutes));
    
    onSubmit({
      ...formData,
      scheduled_at: scheduledAt.toISOString()
    });
    
    // Reset form
    setFormData({
      customer_name: '',
      customer_phone: '',
      customer_email: '',
      service: '',
      channel: 'manual',
      notes: ''
    });
    onOpenChange(false);
  };

  const timeSlots = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#18181B] border-zinc-800 text-zinc-100 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-medium text-zinc-100 font-['Outfit']">
            New Appointment
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label className="text-zinc-300 text-sm">Customer Name</Label>
            <Input
              value={formData.customer_name}
              onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
              placeholder="John Doe"
              className="bg-zinc-900 border-zinc-800 text-zinc-100"
              required
              data-testid="new-appointment-name"
            />
          </div>
          
          <div className="space-y-2">
            <Label className="text-zinc-300 text-sm">Phone Number</Label>
            <Input
              value={formData.customer_phone}
              onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
              placeholder="+1234567890"
              className="bg-zinc-900 border-zinc-800 text-zinc-100"
              required
              data-testid="new-appointment-phone"
            />
          </div>
          
          <div className="space-y-2">
            <Label className="text-zinc-300 text-sm">Email (optional)</Label>
            <Input
              value={formData.customer_email}
              onChange={(e) => setFormData({ ...formData, customer_email: e.target.value })}
              placeholder="john@example.com"
              type="email"
              className="bg-zinc-900 border-zinc-800 text-zinc-100"
              data-testid="new-appointment-email"
            />
          </div>
          
          <div className="space-y-2">
            <Label className="text-zinc-300 text-sm">Service</Label>
            <Select
              value={formData.service}
              onValueChange={(value) => setFormData({ ...formData, service: value })}
            >
              <SelectTrigger className="bg-zinc-900 border-zinc-800 text-zinc-100" data-testid="new-appointment-service">
                <SelectValue placeholder="Select a service" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-800">
                <SelectItem value="Consultation">Consultation</SelectItem>
                <SelectItem value="Standard Service">Standard Service</SelectItem>
                <SelectItem value="Premium Package">Premium Package</SelectItem>
                <SelectItem value="Follow-up">Follow-up</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-zinc-300 text-sm">Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal bg-zinc-900 border-zinc-800 text-zinc-100"
                    data-testid="new-appointment-date"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(date, 'MMM d, yyyy')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-zinc-900 border-zinc-800" align="start">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(d) => d && setDate(d)}
                    disabled={(date) => date < new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            
            <div className="space-y-2">
              <Label className="text-zinc-300 text-sm">Time</Label>
              <Select value={time} onValueChange={setTime}>
                <SelectTrigger className="bg-zinc-900 border-zinc-800 text-zinc-100" data-testid="new-appointment-time">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-800 max-h-60">
                  {timeSlots.map((slot) => (
                    <SelectItem key={slot} value={slot}>
                      {slot}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label className="text-zinc-300 text-sm">Notes (optional)</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Any special requests or notes..."
              className="bg-zinc-900 border-zinc-800 text-zinc-100 resize-none"
              rows={2}
              data-testid="new-appointment-notes"
            />
          </div>
          
          <Button
            type="submit"
            className="w-full bg-violet-600 hover:bg-violet-500 text-white"
            data-testid="create-appointment-button"
          >
            Create Appointment
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [filter, setFilter] = useState('upcoming');

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/api/appointments`, { withCredentials: true });
      setAppointments(data);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const createAppointment = async (appointmentData) => {
    try {
      await axios.post(
        `${API_URL}/api/appointments`,
        appointmentData,
        { withCredentials: true }
      );
      fetchAppointments();
      toast.success('Appointment created successfully');
    } catch (error) {
      console.error('Error creating appointment:', error);
      toast.error('Failed to create appointment');
    }
  };

  const cancelAppointment = async (id) => {
    try {
      await axios.delete(`${API_URL}/api/appointments/${id}`, { withCredentials: true });
      fetchAppointments();
      toast.success('Appointment cancelled');
    } catch (error) {
      console.error('Error cancelling appointment:', error);
      toast.error('Failed to cancel appointment');
    }
  };

  const completeAppointment = async (id) => {
    try {
      await axios.put(
        `${API_URL}/api/appointments/${id}/status`,
        null,
        { params: { status: 'completed' }, withCredentials: true }
      );
      fetchAppointments();
      toast.success('Appointment marked as completed');
    } catch (error) {
      console.error('Error completing appointment:', error);
      toast.error('Failed to complete appointment');
    }
  };

  const filteredAppointments = appointments.filter((apt) => {
    const now = new Date();
    const aptDate = new Date(apt.scheduled_at);
    
    switch (filter) {
      case 'upcoming':
        return aptDate >= now && apt.status !== 'cancelled';
      case 'past':
        return aptDate < now || apt.status === 'completed';
      case 'cancelled':
        return apt.status === 'cancelled';
      default:
        return true;
    }
  }).sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="animate-pulse-soft text-zinc-500">Loading appointments...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-zinc-50 font-['Outfit']">Appointments</h1>
          <p className="text-sm text-zinc-500 mt-1">Manage your scheduled appointments</p>
        </div>
        <Button
          onClick={() => setShowNewDialog(true)}
          className="bg-violet-600 hover:bg-violet-500"
          data-testid="new-appointment-button"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Appointment
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {['upcoming', 'past', 'cancelled', 'all'].map((tab) => (
          <Button
            key={tab}
            variant={filter === tab ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter(tab)}
            className={filter === tab 
              ? 'bg-violet-600 hover:bg-violet-500' 
              : 'border-zinc-800 text-zinc-400 hover:text-zinc-100'
            }
            data-testid={`filter-${tab}`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </Button>
        ))}
      </div>

      {/* Appointments Grid */}
      {filteredAppointments.length === 0 ? (
        <div className="bg-[#18181B] border border-zinc-800 rounded-xl p-12 text-center">
          <CalendarIcon className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-zinc-300 mb-1">No appointments</h3>
          <p className="text-sm text-zinc-500">
            {filter === 'upcoming' 
              ? 'No upcoming appointments scheduled'
              : `No ${filter} appointments found`
            }
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAppointments.map((apt) => (
            <AppointmentCard
              key={apt.id}
              appointment={apt}
              onCancel={cancelAppointment}
              onComplete={completeAppointment}
            />
          ))}
        </div>
      )}

      <NewAppointmentDialog
        open={showNewDialog}
        onOpenChange={setShowNewDialog}
        onSubmit={createAppointment}
      />
    </div>
  );
};

export default Appointments;
