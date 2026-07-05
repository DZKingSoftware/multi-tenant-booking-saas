
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar as CalendarIcon, Clock, ChevronLeft, Plus, Trash2 } from 'lucide-react';
import { staffApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import toast from 'react-hot-toast';

interface WorkSchedule {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

interface Break {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  name: string;
  isActive: boolean;
}

const DAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];

export default function StaffSchedule() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  
  const [workSchedules, setWorkSchedules] = useState<WorkSchedule[]>([]);
  const [breaks, setBreaks] = useState<Break[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // New schedule form
  const [newSchedule, setNewSchedule] = useState({ dayOfWeek: 1, startTime: '09:00', endTime: '18:00' });
  const [newBreak, setNewBreak] = useState({ dayOfWeek: 1, startTime: '13:00', endTime: '14:00', name: 'Tushlik tanaffusi' });

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/staff/login');
      return;
    }
    loadSchedule();
  }, [isAuthenticated]);

  const loadSchedule = async () => {
    try {
      const res = await staffApi.getSchedule();
      setWorkSchedules(res.data.workSchedules);
      setBreaks(res.data.breaks);
    } catch (error) {
      toast.error('Ish grafigini yuklab bo\'lmadi');
    } finally {
      setLoading(false);
    }
  };

  const handleAddSchedule = () => {
    const exists = workSchedules.find((s) => s.dayOfWeek === newSchedule.dayOfWeek);
    if (exists) {
      toast.error('Bu kun uchun ish grafigi allaqachon mavjud');
      return;
    }

    setWorkSchedules([
      ...workSchedules,
      { ...newSchedule, id: `temp-${Date.now()}`, isActive: true },
    ]);
  };

  const handleRemoveSchedule = (id: string) => {
    setWorkSchedules(workSchedules.filter((s) => s.id !== id));
  };

  const handleAddBreak = () => {
    setBreaks([
      ...breaks,
      { ...newBreak, id: `temp-${Date.now()}`, isActive: true },
    ]);
  };

  const handleRemoveBreak = (id: string) => {
    setBreaks(breaks.filter((b) => b.id !== id));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await staffApi.updateSchedule({
        workSchedules: workSchedules.map((s) => ({
          dayOfWeek: s.dayOfWeek,
          startTime: s.startTime,
          endTime: s.endTime,
        })),
        breaks: breaks.map((b) => ({
          dayOfWeek: b.dayOfWeek,
          startTime: b.startTime,
          endTime: b.endTime,
          name: b.name,
        })),
      });
      toast.success('Ish grafigi saqlandi!');
      navigate('/staff/dashboard');
    } catch (error) {
      toast.error('Xatolik yuz berdi');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Yuklanmoqda...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link to="/staff/dashboard" className="text-gray-500 hover:text-gray-700">
            <ChevronLeft className="w-6 h-6" />
          </Link>
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6 text-primary-600" />
            <h1 className="font-bold text-lg">Ish Grafigini Sozlash</h1>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        
        {/* Work Schedules */}
        <div className="card mb-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <CalendarIcon className="w-5 h-5" />
            Ish Kunlari
          </h2>

          {/* Existing schedules */}
          <div className="space-y-2 mb-4">
            {workSchedules.length === 0 ? (
              <p className="text-gray-500 text-sm">Hali ish kuni qo'shilmagan</p>
            ) : (
              workSchedules.map((schedule) => (
                <div key={schedule.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-4">
                    <span className="font-medium w-24">{DAYS[schedule.dayOfWeek]}</span>
                    <span className="text-gray-600">
                      {schedule.startTime} — {schedule.endTime}
                    </span>
                  </div>
                  <button
                    onClick={() => handleRemoveSchedule(schedule.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Add new schedule */}
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Kun</label>
              <select
                value={newSchedule.dayOfWeek}
                onChange={(e) => setNewSchedule({ ...newSchedule, dayOfWeek: Number(e.target.value) })}
                className="input-field"
              >
                {DAYS.map((day, i) => (
                  <option key={i} value={i}>{day}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Boshlanish</label>
              <input
                type="time"
                value={newSchedule.startTime}
                onChange={(e) => setNewSchedule({ ...newSchedule, startTime: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tugash</label>
              <input
                type="time"
                value={newSchedule.endTime}
                onChange={(e) => setNewSchedule({ ...newSchedule, endTime: e.target.value })}
                className="input-field"
              />
            </div>
            <button onClick={handleAddSchedule} className="btn-primary flex items-center gap-1">
              <Plus className="w-4 h-4" />
              Qo'shish
            </button>
          </div>
        </div>

        {/* Breaks */}
        <div className="card mb-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Tanaffuslar
          </h2>

          {/* Existing breaks */}
          <div className="space-y-2 mb-4">
            {breaks.length === 0 ? (
              <p className="text-gray-500 text-sm">Hali tanaffus qo'shilmagan</p>
            ) : (
              breaks.map((breakItem) => (
                <div key={breakItem.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-4">
                    <span className="font-medium w-24">{DAYS[breakItem.dayOfWeek]}</span>
                    <span className="text-gray-600">
                      {breakItem.name}: {breakItem.startTime} — {breakItem.endTime}
                    </span>
                  </div>
                  <button
                    onClick={() => handleRemoveBreak(breakItem.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Add new break */}
          <div className="flex items-end gap-4 flex-wrap">
            <div className="flex-1 min-w-[120px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">Kun</label>
              <select
                value={newBreak.dayOfWeek}
                onChange={(e) => setNewBreak({ ...newBreak, dayOfWeek: Number(e.target.value) })}
                className="input-field"
              >
                {DAYS.map((day, i) => (
                  <option key={i} value={i}>{day}</option>
                ))}
              </select>
            </div>
            <div className="flex-1 min-w-[120px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">Nomi</label>
              <input
                type="text"
                value={newBreak.name}
                onChange={(e) => setNewBreak({ ...newBreak, name: e.target.value })}
                className="input-field"
                placeholder="Tushlik tanaffusi"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Boshlanish</label>
              <input
                type="time"
                value={newBreak.startTime}
                onChange={(e) => setNewBreak({ ...newBreak, startTime: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tugash</label>
              <input
                type="time"
                value={newBreak.endTime}
                onChange={(e) => setNewBreak({ ...newBreak, endTime: e.target.value })}
                className="input-field"
              />
            </div>
            <button onClick={handleAddBreak} className="btn-primary flex items-center gap-1">
              <Plus className="w-4 h-4" />
              Qo'shish
            </button>
          </div>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary w-full"
        >
          {saving ? 'Saqlanmoqda...' : 'O\'zgartirishlarni saqlash'}
        </button>
      </div>
    </div>
  );
}
