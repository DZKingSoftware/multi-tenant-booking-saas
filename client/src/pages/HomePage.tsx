
import { Link } from 'react-router-dom';
import { Calendar, Users, Bell, CheckCircle } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-8 h-8 text-primary-600" />
            <span className="text-xl font-bold">Booking SaaS</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/staff/login" className="btn-secondary">
              Xodim kirish
            </Link>
            <Link to="/book/demo" className="btn-primary">
              Demo bron qilish
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-600 to-primary-800 text-white py-24">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-5xl font-bold mb-6">
            Professional Navbat va<br />Belgilash Tizimi
          </h1>
          <p className="text-xl text-primary-100 max-w-2xl mx-auto mb-8">
            Klinikalar, go'zallik salonlari va o'quv markazlari uchun 
            avtomatlashtirilgan bron qilish tizimi. Mijozlar registratsiyasiz bron qilishsin!
          </p>
          <div className="flex gap-4 justify-center">
            <Link to="/book/demo" className="bg-white text-primary-600 px-8 py-3 rounded-lg font-semibold hover:bg-primary-50 transition-colors">
              Hozir boshlash
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Asosiy imkoniyatlar</h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="card text-center">
              <Calendar className="w-12 h-12 text-primary-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Dinamik Kalendar</h3>
              <p className="text-gray-600">
                FullCalendar asosida xodimlarning bandlik jadvalini real-time ko'ring
              </p>
            </div>

            <div className="card text-center">
              <Users className="w-12 h-12 text-primary-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Xodim Boshqaruvi</h3>
              <p className="text-gray-600">
                Har bir xodim o'z ish grafigi va tanaffuslarini mustaqil sozlashi mumkin
              </p>
            </div>

            <div className="card text-center">
              <Bell className="w-12 h-12 text-primary-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Avtomatik Bildirishnomalar</h3>
              <p className="text-gray-600">
                Telegram Bot va SMS orqali tasdiqlash va eslatmalar yuborish
              </p>
            </div>

            <div className="card text-center">
              <CheckCircle className="w-12 h-12 text-primary-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Double-Booking Yo'q</h3>
              <p className="text-gray-600">
                Maxsus algoritm bir vaqtda ikki marta band qilishni oldini oladi
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-20 bg-gray-100">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">O'rtacha qiymat</h2>
          <p className="text-gray-600 mb-8">
            Tizimning to'liq funksionalligi uchun oylik obuna
          </p>
          <div className="bg-white rounded-2xl shadow-lg p-8 inline-block">
            <div className="text-5xl font-bold text-primary-600 mb-2">
              $1,300 - $2,600
            </div>
            <p className="text-gray-500">oylik obuna</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p>&copy; 2024 Booking SaaS. Barcha huquqlar himoyalangan.</p>
        </div>
      </footer>
    </div>
  );
}
