import React from 'react'
import { useQuery } from 'react-query'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import { 
  Calendar, 
  Clock,
  CheckCircle,
  Plus,
  Eye,
  ChevronRight,
  Stethoscope
} from 'lucide-react'
import { appointmentsAPI } from '../services/api'
import AdminDashboard from './admin/AdminDashboard'

const RoleDashboard = () => {
  const { user, isDoctor, isPatient } = useAuth()
  const navigate = useNavigate()

  // Fetch data based on user role
  const { data: appointmentsData } = useQuery(
    'appointments',
    () => appointmentsAPI.getAll(),
    { enabled: true }
  )

  const appointments = appointmentsData?.data?.data?.appointments || 
                       appointmentsData?.data?.appointments || 
                       []

  // Filter appointments based on user role.
  // General rule: a doctor only ever sees appointments assigned to them.
  const userAppointments = isDoctor
    ? appointments.filter(apt => apt.doctorId._id === user._id)
    : isPatient 
    ? appointments.filter(apt => apt.patientId._id === user._id)
    : appointments

  // Get today's appointments
  const today = new Date().toISOString().split('T')[0]
  const todayAppointments = userAppointments.filter(apt => 
    apt.appointmentDate.split('T')[0] === today
  )

  // Get upcoming appointments (next 7 days)
  const nextWeek = new Date()
  nextWeek.setDate(nextWeek.getDate() + 7)
  const upcomingAppointments = userAppointments.filter(apt => {
    const aptDate = new Date(apt.appointmentDate)
    return aptDate > new Date() && aptDate <= nextWeek
  })

  // Group appointments by department/specialization
  const groupByDept = (apts) => {
    return apts.reduce((groups, apt) => {
      const dept = apt.department || apt.specialization || 'General Consultation'
      if (!groups[dept]) groups[dept] = []
      groups[dept].push(apt)
      return groups
    }, {})
  }

  const todayAppointmentsByDept = groupByDept(todayAppointments)
  const upcomingAppointmentsByDept = groupByDept(upcomingAppointments)

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-800'
      case 'confirmed':
        return 'bg-green-100 text-green-800'
      case 'completed':
        return 'bg-gray-100 text-gray-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-yellow-100 text-yellow-800'
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50/30 p-6">
      <div className="max-w-7xl mx-auto">
        <WelcomeBanner user={user} navigate={navigate} />

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <TodayAppointmentsSection 
            todayAppointmentsByDept={todayAppointmentsByDept}
            totalCount={todayAppointments.length}
            getStatusColor={getStatusColor}
            isPatient={isPatient}
            navigate={navigate}
          />
          <UpcomingAppointmentsSection 
            upcomingAppointmentsByDept={upcomingAppointmentsByDept}
            totalCount={upcomingAppointments.length}
            getStatusColor={getStatusColor}
            isPatient={isPatient}
            navigate={navigate}
          />
        </div>

        <footer className="mt-12 text-center text-gray-500 text-sm py-6 border-t border-gray-200">
          <div className="flex items-center justify-center space-x-6 mb-2">
            <span>© 2024 MediCare Hospital Management System</span>
            <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
            <span>All rights reserved</span>
            <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
            <span>v2.4.1</span>
          </div>
          <p className="text-gray-400">Secure • Reliable • Professional Healthcare Management</p>
        </footer>
      </div>
    </div>
  )
}

// Enhanced Welcome Banner
const WelcomeBanner = ({ user, navigate }) => {
  return (
    <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl shadow-xl overflow-hidden">
      <div className="flex flex-col lg:flex-row">
        {/* Left content area */}
        <div className="p-8 lg:p-10 flex-1">
          <div className="flex items-center mb-6">
            <div className="bg-white/20 p-3 rounded-2xl mr-4 backdrop-blur-sm">
              <Calendar size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white mb-1">
          Welcome back, {user?.firstName}!
        </h1>
              <p className="text-blue-100 text-lg">
                Here's what's happening in your {user?.role} dashboard
              </p>
            </div>
          </div>
          
          <p className="text-blue-100/90 mb-8 max-w-2xl text-lg leading-relaxed">
            Manage appointments and access the healthcare services and information you need
            in one convenient place.
          </p>
          
          <div className="flex flex-wrap gap-3">
            <button 
              onClick={() => {
                try {
                  console.log('Navigating to profile')
                  navigate('/profile')
                } catch (error) {
                  console.error('Error navigating to profile:', error)
                }
              }}
              className="bg-white/10 text-white px-6 py-3 rounded-xl font-semibold hover:bg-white/20 transition-all duration-300 backdrop-blur-sm border border-white/20 flex items-center"
            >
              View Profile
              <Eye size={18} className="ml-2" />
            </button>
          </div>
        </div>
        
      </div>
    </div>
  )
}

// Accent color classes (kept static so Tailwind's JIT compiler picks them up)
const ACCENTS = {
  blue: {
    hoverBorder: 'hover:border-blue-300',
    iconBg: 'bg-blue-100',
    iconBgHover: 'group-hover:bg-blue-200',
    iconText: 'text-blue-600',
    deptText: 'text-blue-600'
  },
  green: {
    hoverBorder: 'hover:border-green-300',
    iconBg: 'bg-green-100',
    iconBgHover: 'group-hover:bg-green-200',
    iconText: 'text-green-600',
    deptText: 'text-green-600'
  }
}

// Shared: a single appointment row
const AppointmentRow = ({ appointment, getStatusColor, isPatient, accent, showDate }) => (
  <div className={`bg-gray-50 rounded-xl p-4 border border-gray-200 ${ACCENTS[accent].hoverBorder} transition-all duration-300 group hover:shadow-md`}>
    <div className="flex items-center justify-between">
      <div className="flex items-center space-x-4">
        <div className={`h-12 w-12 rounded-xl ${ACCENTS[accent].iconBg} flex items-center justify-center ${ACCENTS[accent].iconBgHover} transition-colors`}>
          <Clock className={`h-6 w-6 ${ACCENTS[accent].iconText}`} />
        </div>
        <div>
          <p className="font-semibold text-gray-900">
            {isPatient ? `Dr. ${appointment.doctorName}` : `${appointment.patientName}`}
          </p>
          <p className="text-gray-600 text-sm">
            {showDate
              ? `${new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric'
                })} at ${appointment.startTime}`
              : `${appointment.startTime} - ${appointment.endTime}`}
          </p>
        </div>
      </div>
      <div className="flex items-center space-x-3">
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
          {appointment.status}
        </span>
        {appointment.checkedIn && (
          <CheckCircle className="h-5 w-5 text-green-500" />
        )}
        <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-gray-600" />
      </div>
    </div>
  </div>
)

// Shared: appointments grouped by department/specialization
const AppointmentsByDept = ({ appointmentsByDept, getStatusColor, isPatient, accent, showDate }) => {
  const depts = Object.keys(appointmentsByDept)
  return (
    <div className="space-y-5 max-h-96 overflow-y-auto">
      {depts.map((dept) => (
        <div key={dept}>
          <div className="flex items-center mb-2">
            <Stethoscope className={`h-4 w-4 ${ACCENTS[accent].deptText} mr-2`} />
            <p className="text-sm font-semibold text-gray-700">{dept}</p>
            <span className="ml-2 text-xs text-gray-400">({appointmentsByDept[dept].length})</span>
          </div>
          <div className="space-y-3">
            {appointmentsByDept[dept].map((appointment) => (
              <AppointmentRow
                key={appointment._id}
                appointment={appointment}
                getStatusColor={getStatusColor}
                isPatient={isPatient}
                accent={accent}
                showDate={showDate}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// Enhanced Today's Appointments Section
const TodayAppointmentsSection = ({ todayAppointmentsByDept, totalCount, getStatusColor, isPatient, navigate }) => {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
      <div className="flex items-center mb-6">
        <div className="bg-blue-100 p-3 rounded-xl mr-4">
          <Calendar className="text-blue-600" size={24} />
        </div>
        <div>
          <h2 className="font-bold text-xl text-gray-900">
            Today's Appointments
          </h2>
          <p className="text-gray-500 text-sm">
            By department / specialization
          </p>
        </div>
      </div>
      
      {totalCount > 0 ? (
        <AppointmentsByDept
          appointmentsByDept={todayAppointmentsByDept}
          getStatusColor={getStatusColor}
          isPatient={isPatient}
          accent="blue"
          showDate={false}
        />
      ) : (
        <div className="flex flex-col items-center justify-center py-12 bg-blue-50/50 rounded-xl">
          <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center mb-4 shadow-lg">
            <Calendar className="text-white" size={32} />
          </div>
          <p className="font-semibold text-gray-800 mb-2 text-lg">No appointments today</p>
          <p className="text-gray-500 mb-6 text-center max-w-sm">
            All clear! No scheduled appointments for today. Enjoy your day!
          </p>
          <button 
            onClick={() => {
              try {
                console.log('Navigating to appointments from today section')
                navigate('/appointments')
              } catch (error) {
                console.error('Error navigating to appointments:', error)
              }
            }}
            className="flex items-center bg-blue-600 text-white rounded-xl px-6 py-3 font-semibold hover:bg-blue-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            <Plus size={18} className="mr-2" />
            View All Appointments
          </button>
        </div>
      )}
    </div>
  )
}

// Enhanced Upcoming Appointments Section
const UpcomingAppointmentsSection = ({ upcomingAppointmentsByDept, totalCount, getStatusColor, isPatient, navigate }) => {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
      <div className="flex items-center mb-6">
        <div className="bg-green-100 p-3 rounded-xl mr-4">
          <Clock className="text-green-600" size={24} />
        </div>
        <div>
          <h2 className="font-bold text-xl text-gray-900">
            Upcoming Appointments
          </h2>
          <p className="text-gray-500 text-sm">
            By department / specialization
          </p>
        </div>
      </div>
      
      {totalCount > 0 ? (
        <AppointmentsByDept
          appointmentsByDept={upcomingAppointmentsByDept}
          getStatusColor={getStatusColor}
          isPatient={isPatient}
          accent="green"
          showDate={true}
        />
      ) : (
        <div className="flex flex-col items-center justify-center py-12 bg-green-50/50 rounded-xl">
          <div className="w-24 h-24 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center mb-4 shadow-lg">
            <Clock className="text-white" size={32} />
          </div>
          <p className="font-semibold text-gray-800 mb-2 text-lg">No upcoming appointments</p>
          <p className="text-gray-500 mb-6 text-center max-w-sm">
            No appointments scheduled for the next 7 days. Stay prepared for new schedules!
          </p>
          <button 
            onClick={() => {
              try {
                console.log('Navigating to book appointment from upcoming section')
                navigate('/book-appointment')
              } catch (error) {
                console.error('Error navigating to book appointment:', error)
              }
            }}
            className="flex items-center bg-green-600 text-white rounded-xl px-6 py-3 font-semibold hover:bg-green-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            <Plus size={18} className="mr-2" />
            Schedule New Appointment
          </button>
        </div>
      )}
    </div>
  )
}


// Administrators get their own dashboard. Everyone else keeps the original one.
const Dashboard = () => {
  const { isAdmin } = useAuth()
  return isAdmin ? <AdminDashboard /> : <RoleDashboard />
}

export default Dashboard

