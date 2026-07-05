
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { format } from 'date-fns';
import { Calendar as CalendarIcon, Clock, User, LogOut, Settings } from 'lucide-react';
import { appointmentApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import toast from 'react-hot-toast';
import { formatDate } from '@/lib/utils';

interface Appointment {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  customerName: string;
  customerPhone: string;
  service: {
    id: string;
    name: string;
    color: string;
  };
}

export default function StaffDashboard() {
  const navigate = useNavigate();
  const { staff, logout, isAuthenticated } = useAuthStore();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/staff/login');
      return;
    }
    loadAppointments();
  }, [isAuthenticated]);

  const loadAppointments = async () => {
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const res = await appointmentApi.getMyAppointments(today);
      setAppointments(res.data);
    } catch (error) {
      toast.error('Appointmentlarni yuklab bo\'lmadi');
    } finally {
      setLoading(false);
    }
  };

  const handleEventClick = (info: any) => {
    const apt = appointments.find((a) => a.id === info.event.id);
    setSelectedAppointment(apt || null);
  };

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      await appointmentApi.updateStatus(id, { status });
      toast.success('Status yangilandi');
      setSelectedAppointment(null);
      loadAppointments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Xatolik');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Convert appointments to FullCalendar events
  const calendarEvents = appointments.map((apt) => ({
    id: apt.id,
    title: `${apt.customerName} - ${apt.service.name}`,
    start: apt.startTime,
    end: apt.endTime,
    backgroundColor: apt.service.color || '#3b82f6',
    borderColor: apt.service.color || '#3b82f6',
  }));

  if (!staff) return null;

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CalendarIcon className="w-8 h-8 text-primary-600" />
            <div>
              <h1 className="font-bold">Xodim Kabineti</h1>
              <p className="text-sm text-gray-500">{staff.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/staff/schedule" className="btn-secondary flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Ish grafigi
            </Link>
            <button onClick={handleLogout} className="btn-secondary flex items-center gap-2">
              <LogOut className="w-4 h-4" />
              Chiqish
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Calendar */}
          <div className="lg:col-span-2">
            <div className="card">
              <FullCalendar
                plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                initialView="timeGridDay"
                headerToolbar={{
                  left: 'prev,next today',
                  center: 'title',
                  right: 'timeGridDay,timeGridWeek,dayGridMonth',
                }}
                events={calendarEvents}
                eventClick={handleEventClick}
                slotMinTime="08:00:00"
                slotMaxTime="20:00:00"
                allDaySlot={false}
                height="auto"
                nowIndicator
                selectable
              />
            </div>
          </div>

          {/* Today's Appointments */}
          <div>
            <div className="card">
              <h2 className="text-lg font-semibold mb-4">Bugungi navbatlar</h2>
              
              {loading ? (
                <div className="text-center py-8 text-gray-500">Yuklanmoqda...</div>
              ) : appointments.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  Bugungi kun uchun navbatlar yo'q
                </div>
              ) : (
                <div className="space-y-3">
                  {appointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="p-3 rounded-lg border hover:border-primary-500 cursor-pointer transition-colors"
                      onClick={() => setSelectedAppointment(apt)}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-medium">{apt.customerName}</span>
                        <span className={`
                          px-2 py-0.5 rounded text-xs font-medium
                          ${apt.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' :
                            apt.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-gray-100 text-gray-700'}
                        `}>
                          {apt.status === 'CONFIRMED' ? 'Tasdiqlangan' :
                           apt.status === 'PENDING' ? 'Kutilmoqda' : apt.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {format(new Date(apt.startTime), 'HH:mm')}
                        </span>
                        <span>{apt.service.name}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Appointment Detail Modal */}
      {selectedAppointment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
            <div className="p-6">
              <h3 className="text-xl font-semibold mb-4">Navbat tafsilotlari</h3>
              
              <div className="space-y-3 mb-6">
                <div className="flex justify-between">
                  <span className="text-gray-500">Mijoz:</span>
                  <span className="font-medium">{selectedAppointment.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Telefon:</span>
                  <span className="font-medium">{selectedAppointment.customerPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Xizmat:</span>
                  <span className="font-medium">{selectedAppointment.service.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Vaqt:</span>
                  <span className="font-medium">
                    {formatDate(selectedAppointment.startTime, 'dd MMMM, HH:mm')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Status:</span>
                  <span className={`font-medium ${
                    selectedAppointment.status === 'CONFIRMED' ? 'text-green-600' :
                    selectedAppointment.status === 'PENDING' ? 'text-yellow-600' : 'text-gray-600'
                  }`}>
                    {selectedAppointment.status === 'CONFIRMED' ? 'Tasdiqlangan' :
                     selectedAppointment.status === 'PENDING' ? 'Kutilmoqda' : 
                     selectedAppointment.status}
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                {selectedAppointment.status === 'PENDING' && (
                  <>
                    <button
                      onClick={() => handleStatusUpdate(selectedAppointment.id, 'CONFIRMED')}
                      className="btn-primary flex-1"
                    >
                      Tasdiqlash
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(selectedAppointment.id, 'CANCELLED')}
                      className="btn-secondary flex-1"
                    >
                      Bekor qilish
                    </button>
                  </>
                )}
                {selectedAppointment.status === 'CONFIRMED' && (
                  <>
                    <button
                      onClick={() => handleStatusUpdate(selectedAppointment.id, 'COMPLETED')}
                      className="btn-primary flex-1"
                    >
                      Yakunlash
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(selectedAppointment.id, 'NO_SHOW')}
                      className="btn-secondary flex-1"
                    >
                      Kelmadi
                    </button>
                  </>
                )}
              </div>
            </div>
            
            <div className="px-6 py-4 bg-gray-50 rounded-b-xl">
              <button
                onClick={() => setSelectedAppointment(null)}
                className="w-full text-gray-500 hover:text-gray-700"
              >
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
