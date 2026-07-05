
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { format, addDays } from 'date-fns';
import { ChevronLeft, ChevronRight, Clock, User, Calendar as CalendarIcon } from 'lucide-react';
import { serviceApi, staffApi, availabilityApi, appointmentApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { formatDate } from '@/lib/utils';

interface Service {
  id: string;
  name: string;
  description?: string;
  durationMinutes: number;
  price: number;
  currency: string;
  color?: string;
}

interface Staff {
  id: string;
  name: string;
  avatarUrl?: string;
}

interface TimeSlot {
  time: string;
  dateTime: string;
}

type Step = 'service' | 'staff' | 'datetime' | 'confirm' | 'success';

export default function BookingPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  
  // Booking flow state
  const [step, setStep] = useState<Step>('service');
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  
  // Customer info
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  
  // Loading states
  const [loading, setLoading] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Fetch services and staff on mount
  useEffect(() => {
    if (tenantId) {
      loadServices();
      loadStaff();
    }
  }, [tenantId]);

  // Fetch available slots when date or staff changes
  useEffect(() => {
    if (tenantId && selectedService && selectedStaff) {
      loadAvailableSlots();
    }
  }, [tenantId, selectedService, selectedStaff, selectedDate]);

  const loadServices = async () => {
    try {
      const res = await serviceApi.getByTenant(tenantId!);
      setServices(res.data);
    } catch (error) {
      toast.error('Xizmatlarni yuklab bo\'lmadi');
    }
  };

  const loadStaff = async () => {
    try {
      const res = await staffApi.getByTenant(tenantId!);
      setStaff(res.data);
    } catch (error) {
      toast.error('Xodimlarni yuklab bo\'lmadi');
    }
  };

  const loadAvailableSlots = async () => {
    setLoadingSlots(true);
    try {
      const res = await availabilityApi.getStaffSlots(selectedStaff!.id, {
        tenantId: tenantId!,
        serviceId: selectedService!.id,
        date: format(selectedDate, 'yyyy-MM-dd'),
      });
      setAvailableSlots(res.data);
    } catch (error) {
      toast.error('Mavjud vaqtlarni yuklab bo\'lmadi');
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleServiceSelect = (service: Service) => {
    setSelectedService(service);
    setStep('staff');
  };

  const handleStaffSelect = (s: Staff) => {
    setSelectedStaff(s);
    setStep('datetime');
  };

  const handleSlotSelect = (slot: TimeSlot) => {
    setSelectedSlot(slot);
    setStep('confirm');
  };

  const handleSubmit = async () => {
    if (!selectedService || !selectedStaff || !selectedSlot || !customerName || !customerPhone) {
      toast.error('Iltimos, barcha maydonlarni to\'ldiring');
      return;
    }

    setLoading(true);
    try {
      const startTime = new Date(selectedSlot.dateTime);
      const endTime = new Date(startTime.getTime() + selectedService.durationMinutes * 60 * 1000);

      await appointmentApi.create(tenantId!, {
        staffId: selectedStaff.id,
        serviceId: selectedService.id,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        customerName,
        customerPhone,
        customerEmail: customerEmail || undefined,
        customerNotes: customerNotes || undefined,
      });

      toast.success('Navbat muvaffaqiyatli band qilindi!');
      setStep('success');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const dates = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));

  // ========== RENDER STEPS ==========
  
  if (step === 'success') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="card max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CalendarIcon className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Navbat band qilindi!</h2>
          <p className="text-gray-600 mb-6">
            {customerName}, sizning navbatingiz muvaffaqiyatli qabul qilindi. 
            Tez orada sizga tasdiq xabari yuboriladi.
          </p>
          <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
            <div className="flex justify-between mb-2">
              <span className="text-gray-500">Xizmat:</span>
              <span className="font-medium">{selectedService?.name}</span>
            </div>
            <div className="flex justify-between mb-2">
              <span className="text-gray-500">Xodim:</span>
              <span className="font-medium">{selectedStaff?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Vaqt:</span>
              <span className="font-medium">{formatDate(selectedSlot?.dateTime || '', 'dd MMMM, HH:mm')}</span>
            </div>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="btn-primary w-full"
          >
            Yangi bron qilish
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <h1 className="text-xl font-bold text-center">Navbat band qilish</h1>
        </div>
      </header>

      {/* Progress Steps */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {['service', 'staff', 'datetime', 'confirm'].map((s, i) => (
              <div key={s} className="flex items-center">
                <div className={`
                  w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
                  ${step === s ? 'bg-primary-600 text-white' : 
                    ['service', 'staff', 'datetime', 'confirm'].indexOf(step) > i 
                      ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-600'}
                `}>
                  {['service', 'staff', 'datetime', 'confirm'].indexOf(step) > i ? '✓' : i + 1}
                </div>
                {i < 3 && (
                  <div className={`w-16 h-0.5 mx-2 ${
                    ['service', 'staff', 'datetime', 'confirm'].indexOf(step) > i 
                      ? 'bg-green-500' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-500">
            <span>Xizmat</span>
            <span>Xodim</span>
            <span>Sana/Vaqt</span>
            <span>Tasdiqlash</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        
        {/* Step 1: Service Selection */}
        {step === 'service' && (
          <div>
            <h2 className="text-xl font-semibold mb-6">Qaysi xizmatni tanlaysiz?</h2>
            <div className="grid gap-4">
              {services.map((service) => (
                <button
                  key={service.id}
                  onClick={() => handleServiceSelect(service)}
                  className="card flex items-center justify-between hover:border-primary-500 transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-4">
                    <div 
                      className="w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold"
                      style={{ backgroundColor: service.color || '#3b82f6' }}
                    >
                      {service.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-semibold">{service.name}</h3>
                      {service.description && (
                        <p className="text-sm text-gray-500">{service.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-primary-600">
                      {service.price.toLocaleString()} {service.currency}
                    </div>
                    <div className="text-sm text-gray-500 flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {service.durationMinutes} daqiqa
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Staff Selection */}
        {step === 'staff' && (
          <div>
            <button onClick={() => setStep('service')} className="text-primary-600 mb-4 flex items-center gap-1">
              <ChevronLeft className="w-4 h-4" /> Orqaga
            </button>
            <h2 className="text-xl font-semibold mb-6">Qaysi xodimni tanlaysiz?</h2>
            <div className="grid gap-4">
              {staff.map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleStaffSelect(s)}
                  className="card flex items-center gap-4 hover:border-primary-500 transition-colors cursor-pointer text-left"
                >
                  <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                    {s.avatarUrl ? (
                      <img src={s.avatarUrl} alt={s.name} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      <User className="w-6 h-6 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold">{s.name}</h3>
                    <p className="text-sm text-gray-500">Mavsumiy</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Date & Time Selection */}
        {step === 'datetime' && (
          <div>
            <button onClick={() => setStep('staff')} className="text-primary-600 mb-4 flex items-center gap-1">
              <ChevronLeft className="w-4 h-4" /> Orqaga
            </button>
            <h2 className="text-xl font-semibold mb-6">Qaysi kun va vaqtda?</h2>
            
            {/* Date Selection */}
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Sana</h3>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {dates.map((date) => (
                  <button
                    key={date.toISOString()}
                    onClick={() => setSelectedDate(date)}
                    className={`
                      flex-shrink-0 px-4 py-3 rounded-lg border text-center transition-colors
                      ${format(date, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd')
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-gray-200 hover:border-gray-300'}
                    `}
                  >
                    <div className="text-xs text-gray-500">{format(date, 'EEE')}</div>
                    <div className="font-bold">{format(date, 'd')}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Time Slots */}
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-3">Vaqt</h3>
              {loadingSlots ? (
                <div className="text-center py-8 text-gray-500">Yuklanmoqda...</div>
              ) : availableSlots.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  Bu kunda mavjud vaqtlar yo'q. Iltimos, boshqa kun tanlang.
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {availableSlots.map((slot) => (
                    <button
                      key={slot.time}
                      onClick={() => handleSlotSelect(slot)}
                      className={`
                        px-3 py-2 rounded-lg border text-center text-sm transition-colors
                        ${selectedSlot?.time === slot.time
                          ? 'border-primary-500 bg-primary-50 text-primary-700 font-medium'
                          : 'border-gray-200 hover:border-gray-300'}
                      `}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 4: Confirmation */}
        {step === 'confirm' && (
          <div>
            <button onClick={() => setStep('datetime')} className="text-primary-600 mb-4 flex items-center gap-1">
              <ChevronLeft className="w-4 h-4" /> Orqaga
            </button>
            <h2 className="text-xl font-semibold mb-6">Ma'lumotlaringizni kiriting</h2>
            
            <div className="card space-y-4">
              {/* Summary */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Xizmat:</span>
                  <span className="font-medium">{selectedService?.name}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Xodim:</span>
                  <span className="font-medium">{selectedStaff?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Vaqt:</span>
                  <span className="font-medium">
                    {formatDate(selectedSlot?.dateTime || '', 'dd MMMM, HH:mm')}
                  </span>
                </div>
              </div>

              {/* Form */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ismingiz *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="input-field"
                  placeholder="Ismingizni kiriting"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Telefon raqamingiz *
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="input-field"
                  placeholder="+998 XX XXX XX XX"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email (ixtiyoriy)
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="input-field"
                  placeholder="email@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Izoh (ixtiyoriy)
                </label>
                <textarea
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  className="input-field"
                  rows={3}
                  placeholder="Qo'shimcha ma'lumot..."
                />
              </div>

              <button
                onClick={handleSubmit}
                disabled={loading || !customerName || !customerPhone}
                className="btn-primary w-full mt-4"
              >
                {loading ? 'Yuklanmoqda...' : 'Navbatni band qilish'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
