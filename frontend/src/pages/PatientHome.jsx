import React, { useState, useEffect } from 'react'
import { useQuery, useMutation } from 'react-query'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  Calendar,
  UserCheck,
  CreditCard,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  Heart,
  Activity,
  Shield,
  Star,
  ChevronRight,
  ChevronLeft,
  Plus,
  Download,
  Share2,
  ArrowRight,
  Play,
  Award,
  Users,
  TrendingUp,
  ShieldCheck,
  Eye,
  Edit,
  MoreVertical,
  Bell,
  Search,
  Filter,
  BarChart3,
  Stethoscope,
  Pill,
  Microscope,
  Trash2,
  HeartPulse,
  AlertTriangle,
  LayoutList
} from 'lucide-react'
import { appointmentsAPI, doctorsAPI, healthCardsAPI } from '../services/api'
import toast from 'react-hot-toast'

const PatientHome = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [currentSlide, setCurrentSlide] = useState(0)
  const [deleteConfirmId, setDeleteConfirmId] = useState(null)

  // Fetch patient data
  const { data: appointmentsData } = useQuery(
    'patient-appointments',
    () => appointmentsAPI.getAll(),
    { enabled: true }
  )

  const { data: doctorsData } = useQuery(
    'doctors',
    () => doctorsAPI.getAll(),
    { enabled: true }
  )

  const { data: healthCardData } = useQuery(
    'patient-health-card',
    () => healthCardsAPI.getByPatient(user?._id),
    {
      enabled: !!user?._id,
      retry: false
    }
  )

  const { data: requestData } = useQuery(
    'my-health-card-request',
    () => healthCardsAPI.getMyRequest(),
    {
      enabled: !!user,
      retry: 1
    }
  )

  // Delete appointment mutation
  const deleteAppointmentMutation = useMutation(
    (appointmentId) => appointmentsAPI.delete(appointmentId),
    {
      onSuccess: () => {
        toast.success('Appointment deleted successfully')
        setDeleteConfirmId(null)
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to delete appointment')
        setDeleteConfirmId(null)
      }
    }
  )

  const appointments = appointmentsData?.data?.appointments || []
  const doctors = doctorsData?.data?.doctors || []
  const healthCard = healthCardData?.data?.data?.healthCard ||
                     healthCardData?.data?.healthCard
  const request = requestData?.data?.data?.request || requestData?.data?.request

  // Filter patient's appointments
  const patientAppointments = appointments.filter(apt =>
    apt.patientId._id === user?._id
  )

  // Get today's date
  const today = new Date().toISOString().split('T')[0]
  const todayAppointments = patientAppointments.filter(apt =>
    apt.appointmentDate.split('T')[0] === today
  )

  // Get upcoming appointments (next 7 days)
  const nextWeek = new Date()
  nextWeek.setDate(nextWeek.getDate() + 7)
  const upcomingAppointments = patientAppointments.filter(apt => {
    const aptDate = new Date(apt.appointmentDate)
    return aptDate > new Date() && aptDate <= nextWeek
  })

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-50 text-blue-700 border-blue-200'
      case 'confirmed':
        return 'bg-green-50 text-green-700 border-green-200'
      case 'completed':
        return 'bg-gray-50 text-gray-700 border-gray-200'
      case 'cancelled':
        return 'bg-red-50 text-red-700 border-red-200'
      default:
        return 'bg-yellow-50 text-yellow-700 border-yellow-200'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'scheduled':
        return <Clock className="h-3 w-3" />
      case 'confirmed':
        return <CheckCircle className="h-3 w-3" />
      case 'completed':
        return <CheckCircle className="h-3 w-3" />
      case 'cancelled':
        return <AlertCircle className="h-3 w-3" />
      default:
        return <Clock className="h-3 w-3" />
    }
  }

  const handleDeleteAppointment = (appointmentId) => {
    setDeleteConfirmId(appointmentId)
  }

  const confirmDelete = () => {
    if (deleteConfirmId) {
      deleteAppointmentMutation.mutate(deleteConfirmId)
    }
  }

  const cancelDelete = () => {
    setDeleteConfirmId(null)
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A'
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl shadow-xl overflow-hidden mb-8">
          <div className="p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1 mb-6 lg:mb-0">
              <h1 className="text-3xl font-bold text-white mb-2">
                Welcome back, {user?.firstName}!
              </h1>
              <p className="text-blue-100 text-lg">
                Here's your medical dashboard overview for today
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => navigate('/book-appointment')}
                className="bg-white/20 text-white px-6 py-3 rounded-xl font-semibold hover:bg-white/30 transition-all duration-300 backdrop-blur-sm border border-white/20 flex items-center"
              >
                <Plus className="h-5 w-5 mr-2" />
                Book Appointment
              </button>
              <button
                onClick={() => navigate('/doctors')}
                className="bg-white/20 text-white px-6 py-3 rounded-xl font-semibold hover:bg-white/30 transition-all duration-300 backdrop-blur-sm border border-white/20 flex items-center"
              >
                <UserCheck className="h-5 w-5 mr-2" />
                Find Doctor
              </button>
            </div>
          </div>
        </div>

        {/* Today's Appointments & Upcoming Appointments - Side by Side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Today's Appointments */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Calendar className="h-5 w-5 text-blue-600" />
                Today's Appointments
                <span className="text-sm font-normal text-gray-500 bg-white px-2 py-1 rounded-full border">
                  {todayAppointments.length}
                </span>
              </h2>
              <button
                onClick={() => navigate('/appointments')}
                className="bg-white hover:bg-gray-100 p-2 rounded-lg transition-colors"
              >
                <Eye className="h-4 w-4 text-gray-600" />
              </button>
            </div>

            <div className="p-6">
              {todayAppointments.length > 0 ? (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {todayAppointments.map((appointment) => (
                    <div
                      key={appointment._id}
                      className="bg-gray-50 rounded-xl p-4 border border-gray-200 hover:border-blue-300 transition-all duration-300 group hover:shadow-md"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="h-12 w-12 rounded-xl bg-blue-100 flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                            <Calendar className="h-6 w-6 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">Dr. {appointment.doctorName}</p>
                            <p className="text-sm text-gray-600">{formatTime(appointment.startTime)} - {formatTime(appointment.endTime)}</p>
                            <p className="text-gray-500 text-xs mt-1">{appointment.appointmentType}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(appointment.status)}`}>
                            {getStatusIcon(appointment.status)}
                            <span className="ml-1.5 capitalize">{appointment.status}</span>
                          </span>
                          {appointment.checkedIn && (
                            <CheckCircle className="h-5 w-5 text-green-500" />
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteAppointment(appointment._id)
                            }}
                            className="text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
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
                    onClick={() => navigate('/book-appointment')}
                    className="flex items-center bg-blue-600 text-white rounded-xl px-6 py-3 font-semibold hover:bg-blue-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    <Plus size={18} className="mr-2" />
                    Book Appointment
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Upcoming Appointments - Same size as Today's */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-green-50 to-emerald-50 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Clock className="h-5 w-5 text-green-600" />
                Upcoming Appointments
                <span className="text-sm font-normal text-gray-500 bg-white px-2 py-1 rounded-full border">
                  {upcomingAppointments.length}
                </span>
              </h2>
              <button
                onClick={() => navigate('/appointments')}
                className="bg-white hover:bg-gray-100 p-2 rounded-lg transition-colors"
              >
                <Eye className="h-4 w-4 text-gray-600" />
              </button>
            </div>

            <div className="p-6">
              {upcomingAppointments.length > 0 ? (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {upcomingAppointments.slice(0, 6).map((appointment) => (
                    <div key={appointment._id} className="bg-gray-50 rounded-xl p-4 border border-gray-200 hover:border-green-300 transition-all duration-300 group hover:shadow-md">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="h-12 w-12 rounded-xl bg-green-100 flex items-center justify-center group-hover:bg-green-200 transition-colors">
                            <Clock className="h-6 w-6 text-green-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">Dr. {appointment.doctorName}</p>
                            <p className="text-sm text-gray-600">
                              {formatDate(appointment.appointmentDate)} at {formatTime(appointment.startTime)}
                            </p>
                            <p className="text-gray-500 text-xs mt-1">
                              {appointment.appointmentType} • Room {appointment.room || 'TBD'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(appointment.status)}`}>
                            {getStatusIcon(appointment.status)}
                            <span className="ml-1.5 capitalize">{appointment.status}</span>
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteAppointment(appointment._id)
                            }}
                            className="text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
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
                    onClick={() => navigate('/book-appointment')}
                    className="flex items-center bg-green-600 text-white rounded-xl px-6 py-3 font-semibold hover:bg-green-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    <Plus size={18} className="mr-2" />
                    Schedule New Appointment
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Medicine Reminder Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden mb-8">
          <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-amber-50 to-orange-50 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <HeartPulse className="h-5 w-5 text-amber-600" />
              Medicine Reminders
            </h2>
          </div>
          <div className="p-6">
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl p-6 border border-amber-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-14 h-14 bg-amber-100 rounded-xl flex items-center justify-center">
                    <HeartPulse className="h-7 w-7 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Take your medications on time</h3>
                    <p className="text-gray-600 text-sm mt-1">Set reminders for your prescribed medicines</p>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/medical-records')}
                  className="bg-amber-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-amber-700 transition-colors flex items-center"
                >
                  <Pill className="h-4 w-4 mr-2" />
                  View Prescriptions
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Health Card at Bottom */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-pink-50 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Shield className="h-5 w-5 text-purple-600" />
              Health Card
            </h2>
          </div>
          <div className="p-6">
            {healthCard ? (
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-5 text-white">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="text-blue-100 text-sm">Card Number</p>
                      <p className="text-xl font-mono font-bold">{healthCard.cardNumber}</p>
                    </div>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      healthCard.status === 'active' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                    }`}>
                      {healthCard.status === 'active' ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <div>
                      <p className="text-blue-100">Blood Type</p>
                      <p className="font-semibold">{healthCard.bloodType || 'Not specified'}</p>
                    </div>
                    <div>
                      <p className="text-blue-100">Expires</p>
                      <p className="font-semibold">
                        {new Date(healthCard.expiryDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => navigate('/health-cards')}
                    className="flex-1 bg-gray-100 text-gray-700 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-200 flex items-center justify-center"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </button>
                  <button
                    onClick={() => navigate('/health-cards')}
                    className="flex-1 bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-blue-700 flex items-center justify-center"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Details
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-6">
                <CreditCard className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Health Card</h3>
                {request ? (
                  <div>
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium mb-3 ${
                      request.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      request.status === 'approved' ? 'bg-green-100 text-green-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {request.status === 'pending' && <Clock className="h-3 w-3 mr-1" />}
                      {request.status === 'approved' && <CheckCircle className="h-3 w-3 mr-1" />}
                      {request.status === 'rejected' && <AlertCircle className="h-3 w-3 mr-1" />}
                      Request {request.status}
                    </div>
                    <p className="text-gray-500 mb-4 text-sm">
                      {request.status === 'pending' && 'Your request is being reviewed by admin.'}
                      {request.status === 'approved' && 'Your health card has been issued!'}
                      {request.status === 'rejected' && 'Your request was rejected. You can submit a new one.'}
                    </p>
                    <button
                      onClick={() => navigate('/health-cards')}
                      className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-blue-700 w-full"
                    >
                      {request.status === 'rejected' ? 'Request Again' : 'View Status'}
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="text-gray-500 mb-4 text-sm">
                      Request your digital health card to access medical services.
                    </p>
                    <button
                      onClick={() => navigate('/health-cards')}
                      className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-blue-700 w-full flex items-center justify-center"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Request Health Card
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Delete Confirmation Dialog */}
        {deleteConfirmId && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4 shadow-2xl">
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mr-4">
                  <Trash2 className="h-6 w-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Delete Appointment</h3>
                  <p className="text-sm text-gray-500">This action cannot be undone</p>
                </div>
              </div>

              <p className="text-gray-700 mb-6">
                Are you sure you want to permanently delete this cancelled appointment?
                This action cannot be undone and the appointment will be removed from your records.
              </p>

              <div className="flex space-x-3">
                <button
                  onClick={cancelDelete}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  disabled={deleteAppointmentMutation.isLoading}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-red-400 transition-colors flex items-center justify-center"
                >
                  {deleteAppointmentMutation.isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Deleting...
                    </>
                  ) : (
                    'Delete Appointment'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default PatientHome