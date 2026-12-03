import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  Calendar,
  Search,
  Clock,
  CheckCircle,
  AlertCircle,
  UserCheck,
  XCircle,
  Check,
  X,
  Eye,
  Filter,
  FileText,
  Pill,
  Activity,
  Plus,
  Save,
  Stethoscope,
  ChevronDown,
  Users,
  MapPin,
  Phone,
  Mail,
  Trash2,
  Edit3,
  Download,
  MoreVertical,
  Heart,
  Thermometer,
  Scale,
  Ruler,
  ChevronRight,
  MessageSquare,
  AlertTriangle,
  RotateCcw
} from 'lucide-react'
import { appointmentsAPI, medicalRecordsAPI } from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import toast from 'react-hot-toast'

const DoctorAppointments = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterType, setFilterType] = useState('all')
  const [filterDate, setFilterDate] = useState('')
  const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [showCompleteModal, setShowCompleteModal] = useState(false)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [showMedicalRecordsModal, setShowMedicalRecordsModal] = useState(false)
  const [showStatsModal, setShowStatsModal] = useState(false)
  const [currentAppointmentId, setCurrentAppointmentId] = useState(null)
  const [activeTab, setActiveTab] = useState('today')
  const [cancelReason, setCancelReason] = useState('')

  // Form state for completing appointment
  const [formData, setFormData] = useState({
    patientId: '',
    appointmentId: '',
    recordType: 'consultation',
    diagnosis: { mainProblem: '', symptoms: '', notes: '' },
    treatment: { medications: [], procedures: '', recommendations: '' },
    followUp: { nextAppointment: '', instructions: '', warningSigns: '' },
    doctorNotes: '',
    patientComplaints: ''
  })
  const [currentMedication, setCurrentMedication] = useState({
    name: '', dosage: '', frequency: '', duration: '', instructions: ''
  })

  // Frequency, dosage, duration options
  const frequencyOptions = [
    'Once daily', 'Twice daily', 'Three times daily', 'Four times daily',
    'Every 6 hours', 'Every 8 hours', 'Every 12 hours', 'As needed',
    'Weekly', 'Monthly', 'Before meals', 'After meals', 'At bedtime'
  ]
  const dosageOptions = [
    '5mg', '10mg', '25mg', '50mg', '100mg', '200mg', '250mg', '500mg', '1g',
    '2.5ml', '5ml', '10ml', '15ml', '20ml',
    '1 tablet', '2 tablets', '1 capsule', '2 capsules',
    '1 drop', '2 drops', '1 puff', '2 puffs',
    '1 patch', '1 sachet', '1 vial'
  ]
  const durationOptions = [
    '1 day', '3 days', '5 days', '7 days', '10 days', '14 days', '21 days',
    '1 month', '2 months', '3 months', '6 months', '1 year',
    'Until finished', 'As directed'
  ]

  const { data: appointmentsData, isLoading, error } = useQuery(
    'doctor-appointments',
    () => appointmentsAPI.getAll(),
    {
      enabled: true,
      refetchInterval: 30000
    }
  )

  // Mutation: Update appointment status
  const updateStatusMutation = useMutation(
    ({ appointmentId, newStatus, reason }) => {
      if (newStatus === 'cancelled') {
        return appointmentsAPI.cancel(appointmentId)
      }
      return appointmentsAPI.update(appointmentId, { status: newStatus, cancellationReason: reason })
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('doctor-appointments')
        toast.success('Appointment status updated successfully')
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to update appointment status')
      }
    }
  )

  // Mutation: Create medical record
  const createMedicalRecordMutation = useMutation(
    (recordData) => medicalRecordsAPI.create(recordData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('doctor-appointments')
        queryClient.invalidateQueries('doctor-medical-records')
        toast.success('Medical record created successfully')
        setShowCompleteModal(false)
        resetForm()
      },
      onError: (error) => {
        console.error('Submission error:', error)
        toast.error(error.response?.data?.message || 'Failed to create medical record')
      }
    }
  )

  const appointments = appointmentsData?.data?.data?.appointments ||
                       appointmentsData?.data?.appointments || []

                       // Get patient information from cached fields or populated patientId
const getPatientName = (appointment) => {
  const patient = appointment.patientId

  if (appointment.patientName?.trim()) {
    return appointment.patientName
  }

  if (patient && typeof patient === 'object') {
    return `${patient.firstName || ''} ${patient.lastName || ''}`.trim() || 'Unknown Patient'
  }

  return 'Unknown Patient'
}

const getPatientEmail = (appointment) => {
  return appointment.patientEmail || appointment.patientId?.email || 'N/A'
}

const getPatientPhone = (appointment) => {
  return appointment.patientPhone || appointment.patientId?.phone || 'N/A'
}

  // Filter appointments assigned to this doctor
  const doctorAppointments = appointments.filter(apt => apt.doctorId?._id === user?._id)

  // Get today's date
  const today = new Date().toISOString().split('T')[0]

  // Categorize appointments
  const todayAppointments = doctorAppointments.filter(apt =>
    apt.appointmentDate.split('T')[0] === today && ['scheduled', 'confirmed'].includes(apt.status)
  )
  const upcomingAppointments = doctorAppointments.filter(apt => {
    const aptDate = apt.appointmentDate.split('T')[0]
    return aptDate > today && ['scheduled', 'confirmed'].includes(apt.status)
  })
  const completedAppointments = doctorAppointments.filter(apt => apt.status === 'completed')
  const cancelledAppointments = doctorAppointments.filter(apt => apt.status === 'cancelled')
  const noShowAppointments = doctorAppointments.filter(apt => apt.status === 'no_show')

  const filteredAppointments = doctorAppointments.filter(apt => {
const matchesSearch =
  getPatientName(apt).toLowerCase().includes(searchTerm.toLowerCase()) ||
  apt.reason?.toLowerCase().includes(searchTerm.toLowerCase()) ||
  apt.appointmentType?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = filterStatus === 'all' || apt.status === filterStatus
    const matchesType = filterType === 'all' || apt.appointmentType === filterType
    const matchesDate = !filterDate || apt.appointmentDate.split('T')[0] === filterDate

    return matchesSearch && matchesStatus && matchesType && matchesDate
  })

  const displayAppointments = activeTab === 'today' ? todayAppointments :
                             activeTab === 'upcoming' ? upcomingAppointments :
                             activeTab === 'completed' ? completedAppointments :
                             filteredAppointments

  // Statistics for modals
  const stats = {
    byDepartment: {},
    bySpecialization: {},
    byType: {}
  }

  doctorAppointments.forEach(apt => {
    const dept = apt.department || 'General'
    const spec = apt.doctorSpecialization || 'General Practice'
    const type = apt.appointmentType || 'consultation'

    stats.byDepartment[dept] = (stats.byDepartment[dept] || 0) + 1
    stats.bySpecialization[spec] = (stats.bySpecialization[spec] || 0) + 1
    stats.byType[type] = (stats.byType[type] || 0) + 1
  })

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-500/10 text-blue-600 border-blue-200'
      case 'confirmed': return 'bg-emerald-500/10 text-emerald-600 border-emerald-200'
      case 'completed': return 'bg-gray-500/10 text-gray-600 border-gray-200'
      case 'cancelled': return 'bg-red-500/10 text-red-600 border-red-200'
      case 'no_show': return 'bg-amber-500/10 text-amber-600 border-amber-200'
      default: return 'bg-gray-500/10 text-gray-600 border-gray-200'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'scheduled': return <Clock className="h-3.5 w-3.5" />
      case 'confirmed': return <CheckCircle className="h-3.5 w-3.5" />
      case 'completed': return <Check className="h-3.5 w-3.5" />
      case 'cancelled': return <XCircle className="h-3.5 w-3.5" />
      case 'no_show': return <AlertCircle className="h-3.5 w-3.5" />
      default: return <Clock className="h-3.5 w-3.5" />
    }
  }

  

  const handleStatusChange = (appointmentId, newStatus, reason = '') => {
    if (window.confirm(`Are you sure you want to change the status to "${newStatus.replace('_', ' ')}"?`)) {
      updateStatusMutation.mutate({ appointmentId, newStatus, reason })
      if (newStatus === 'cancelled') setShowCancelModal(false)
    }
  }

  const handleViewDetails = (appointment) => {
    setSelectedAppointment(appointment)
    setShowDetailsModal(true)
  }

  const handleOpenCompleteModal = (appointment) => {
    setCurrentAppointmentId(appointment._id)
    setFormData({
      patientId: appointment.patientId?._id || appointment.patientId,
      appointmentId: appointment._id,
      recordType: 'consultation',
      diagnosis: {
        mainProblem: appointment.reason || '',
        symptoms: Array.isArray(appointment.symptoms) ? appointment.symptoms.join(', ') : '',
        notes: ''
      },
      treatment: { medications: [], procedures: '', recommendations: '' },
      followUp: { nextAppointment: '', instructions: '', warningSigns: '' },
      doctorNotes: '',
      patientComplaints: appointment.reason || ''
    })
    setCurrentMedication({ name: '', dosage: '', frequency: '', duration: '', instructions: '' })
    setShowCompleteModal(true)
  }

  const handleOpenCancelModal = (appointment) => {
    setCurrentAppointmentId(appointment._id)
    setCancelReason('')
    setShowCancelModal(true)
  }

  const handleOpenMedicalRecords = (appointment) => {
    setSelectedAppointment(appointment)
    setShowMedicalRecordsModal(true)
  }

  const handleShowStats = () => {
    setShowStatsModal(true)
  }

  const resetForm = () => {
    setFormData({
      patientId: '',
      appointmentId: '',
      recordType: 'consultation',
      diagnosis: { mainProblem: '', symptoms: '', notes: '' },
      treatment: { medications: [], procedures: '', recommendations: '' },
      followUp: { nextAppointment: '', instructions: '', warningSigns: '' },
      doctorNotes: '',
      patientComplaints: ''
    })
    setCurrentMedication({ name: '', dosage: '', frequency: '', duration: '', instructions: '' })
  }

  const handleInputChange = (section, field, value) => {
    if (section) {
      setFormData(prev => ({ ...prev, [section]: { ...prev[section], [field]: value } }))
    } else {
      setFormData(prev => ({ ...prev, [field]: value }))
    }
  }

  const handleAddMedication = () => {
    if (currentMedication.name && currentMedication.dosage) {
      setFormData(prev => ({
        ...prev,
        treatment: {
          ...prev.treatment,
          medications: [...prev.treatment.medications, { ...currentMedication }]
        }
      }))
      setCurrentMedication({ name: '', dosage: '', frequency: '', duration: '', instructions: '' })
      toast.success('Medication added to list')
    } else {
      toast.error('Please fill in medication name and dosage')
    }
  }

  const handleRemoveMedication = (index) => {
    setFormData(prev => ({
      ...prev,
      treatment: {
        ...prev.treatment,
        medications: prev.treatment.medications.filter((_, i) => i !== index)
      }
    }))
    toast.success('Medication removed')
  }

  const handleSubmitComplete = (e) => {
    e.preventDefault()

    if (!user?._id) {
      toast.error('Doctor not authenticated. Please log in again.')
      return
    }

    if (!formData.patientId || !formData.appointmentId) {
      toast.error('Patient or appointment information is missing')
      return
    }

    if (formData.treatment.medications.length === 0) {
      toast.error('At least one medication is required')
      return
    }

    const submitData = {
      doctorId: user._id,
      ...formData,
      diagnosis: {
        ...formData.diagnosis,
        symptoms: formData.diagnosis.symptoms
          ? formData.diagnosis.symptoms.split(',').map(s => s.trim()).filter(Boolean)
          : []
      },
      treatment: {
        ...formData.treatment,
        procedures: formData.treatment.procedures
          ? formData.treatment.procedures.split(',').map(s => s.trim()).filter(Boolean)
          : [],
        recommendations: formData.treatment.recommendations
          ? formData.treatment.recommendations.split(',').map(s => s.trim()).filter(Boolean)
          : []
      },
      followUp: {
        ...formData.followUp,
        warningSigns: formData.followUp.warningSigns
          ? formData.followUp.warningSigns.split(',').map(s => s.trim()).filter(Boolean)
          : []
      }
    }

    createMedicalRecordMutation.mutate(submitData)
    // Update appointment status to completed
    handleStatusChange(formData.appointmentId, 'completed')
  }

  const handleConfirmCancel = () => {
    if (!cancelReason.trim()) {
      toast.error('Please provide a reason for cancellation')
      return
    }
    handleStatusChange(currentAppointmentId, 'cancelled', cancelReason)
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
    const [hours, minutes] = timeString.split(':')
    const hour = parseInt(hours)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    const displayHour = hour % 12 || 12
    return `${displayHour}:${minutes} ${ampm}`
  }

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-gray-600">Loading your appointments...</p>
      </div>
    </div>
  )

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
          <h3 className="text-xl font-semibold text-red-800 mb-2">Error Loading Appointments</h3>
          <p className="text-red-600 mb-4">
            {error.response?.data?.message || 'Failed to load appointments. Please try again.'}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50/30 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Enhanced Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-white rounded-xl shadow-sm border border-gray-100">
                <Calendar className="h-6 w-6 text-blue-600" />
              </div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-blue-900 bg-clip-text text-transparent">
                My Appointments
              </h1>
            </div>
            <p className="text-gray-600 text-lg">Manage your patient appointments</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleShowStats}
              className="inline-flex items-center px-4 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-medium hover:from-purple-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              <Activity className="h-4 w-4 mr-2" />
              Appointment Stats
            </button>
          </div>
        </div>

        {/* Stats Cards - Top */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              label: "Today's Appointments",
              value: todayAppointments.length,
              icon: Calendar,
              color: 'blue',
              gradient: 'from-blue-500 to-cyan-500'
            },
            {
              label: 'Upcoming',
              value: upcomingAppointments.length,
              icon: Clock,
              color: 'emerald',
              gradient: 'from-emerald-500 to-green-500'
            },
            {
              label: 'Completed',
              value: completedAppointments.length,
              icon: CheckCircle,
              color: 'gray',
              gradient: 'from-gray-400 to-gray-500'
            },
            {
              label: 'Total Patients',
              value: [...new Set(doctorAppointments.map(a => a.patientId?._id || a.patientId))].length,
              icon: Users,
              color: 'purple',
              gradient: 'from-purple-500 to-pink-500'
            }
          ].map((stat, index) => (
            <div
              key={stat.label}
              className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 hover:scale-105 group cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">{stat.label}</p>
                  <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.gradient} shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                  <stat.icon className="h-6 w-6 text-white" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Search, Filters and Tabs */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex flex-col lg:flex-row gap-6 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search patients, reasons, or appointment types..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 focus:bg-white"
                />
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              <div className="relative">
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="appearance-none px-4 py-4 pr-10 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 cursor-pointer"
                >
                  <option value="all">All Status</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="no_show">No Show</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
              <div className="relative">
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="appearance-none px-4 py-4 pr-10 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 cursor-pointer"
                >
                  <option value="all">All Types</option>
                  <option value="consultation">Consultation</option>
                  <option value="follow_up">Follow-up</option>
                  <option value="emergency">Emergency</option>
                  <option value="checkup">Checkup</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
              <div className="relative">
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="appearance-none px-4 py-4 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-gray-200 -mx-6 px-6">
            {[
              { id: 'today', label: "Today's", count: todayAppointments.length },
              { id: 'upcoming', label: 'Upcoming', count: upcomingAppointments.length },
              { id: 'completed', label: 'Completed', count: completedAppointments.length },
              { id: 'all', label: 'All', count: filteredAppointments.length }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center px-4 py-3 border-b-2 font-medium text-sm transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 bg-blue-50/50'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
                {tab.count > 0 && (
                  <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${
                    activeTab === tab.id
                      ? 'bg-blue-100 text-blue-600'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* List View */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-blue-50/30">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-600" />
                {activeTab === 'today' ? "Today's Appointments" :
                 activeTab === 'upcoming' ? 'Upcoming Appointments' :
                 activeTab === 'completed' ? 'Completed Appointments' :
                 'All Appointments'}
                <span className="text-sm font-normal text-gray-500 bg-white px-2 py-1 rounded-full border">
                  {displayAppointments.length}
                </span>
              </h2>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Activity className="h-4 w-4" />
                Auto-refreshing every 30 seconds
              </div>
            </div>
          </div>

          {displayAppointments.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {displayAppointments.map((appointment) => (
                <div key={appointment._id} className="p-6 hover:bg-gray-50/50 transition-all duration-200 group">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Patient Info */}
                    <div className="flex items-center gap-4 flex-1 min-w-0" onClick={() => handleViewDetails(appointment)} style={{ cursor: 'pointer' }}>
                      <div className="relative flex-shrink-0">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
                          <span className="text-white font-semibold text-sm">
                            {getPatientName(appointment).charAt(0).toUpperCase()}
                          </span>
                        </div>
                        {appointment.status === 'confirmed' && (
                          <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center">
                            <Check className="h-3 w-3 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                         <h3 className="font-semibold text-gray-900 truncate">
  {getPatientName(appointment)}
</h3>
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium border ${getStatusColor(appointment.status)} flex-shrink-0`}>
                            {getStatusIcon(appointment.status)}
                            <span className="ml-1.5 capitalize">{appointment.status?.replace('_', ' ')}</span>
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 truncate">
  {getPatientEmail(appointment)}
</p>
                        <p className="text-sm text-gray-500 mt-1 truncate">{appointment.reason}</p>
                      </div>
                    </div>

                    {/* Appointment Details */}
                    <div className="flex flex-col gap-2 min-w-[200px] lg:min-w-auto">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Calendar className="h-4 w-4" />
                        {formatDate(appointment.appointmentDate)}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Clock className="h-4 w-4" />
                        {formatTime(appointment.startTime)} - {formatTime(appointment.endTime)}
                      </div>
                    </div>

                    {/* Type */}
                    <div className="flex flex-col gap-2 min-w-[150px] lg:min-w-auto">
                      <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {appointment.appointmentType?.replace('_', ' ')}
                      </span>
                      {appointment.department && (
                        <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
                          <MapPin className="h-3 w-3 mr-1.5" />
                          {appointment.department}
                        </span>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 lg:ml-4">
                      {/* View Medical Records Button */}
                      <button
                        onClick={(e) => { e.stopPropagation(); handleOpenMedicalRecords(appointment); }}
                        className="p-2.5 text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all duration-200 border border-gray-200 hover:border-indigo-200"
                        title="View Medical Records"
                      >
                        <FileText className="h-4 w-4" />
                      </button>

                      {/* Action Buttons based on tab/status */}
                      {activeTab === 'today' && ['scheduled', 'confirmed'].includes(appointment.status) && (
                        <>
                          <button
                            onClick={() => handleOpenCompleteModal(appointment)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-xl transition-all duration-200"
                          >
                            <CheckCircle className="h-4 w-4" />
                            Complete
                          </button>
                          <button
                            onClick={() => handleStatusChange(appointment._id, 'no_show')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition-all duration-200"
                          >
                            <AlertTriangle className="h-4 w-4" />
                            No Show
                          </button>
                        </>
                      )}

                      {activeTab === 'upcoming' && ['scheduled', 'confirmed'].includes(appointment.status) && (
                        <>
                          <button
                            onClick={() => handleStatusChange(appointment._id, 'confirmed')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all duration-200"
                          >
                            <CheckCircle className="h-4 w-4" />
                            Confirm
                          </button>
                          <button
                            onClick={() => handleOpenCancelModal(appointment)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-xl transition-all duration-200"
                          >
                            <XCircle className="h-4 w-4" />
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 mb-4">
                <Calendar className="h-10 w-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {searchTerm || filterStatus !== 'all' || filterType !== 'all' || filterDate ? 'No appointments found' : 'No appointments yet'}
              </h3>
              <p className="text-gray-500 max-w-sm mx-auto mb-6">
                {searchTerm || filterStatus !== 'all' || filterType !== 'all' || filterDate
                  ? 'Try adjusting your search or filter criteria'
                  : 'Appointments will appear here when patients book with you'
                }
              </p>
              {(searchTerm || filterStatus !== 'all' || filterType !== 'all' || filterDate) && (
                <button
                  onClick={() => { setSearchTerm(''); setFilterStatus('all'); setFilterType('all'); setFilterDate(''); }}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
                >
                  Clear Filters
                </button>
              )}
            </div>
          )}
        </div>

        {/* Enhanced Details Modal */}
        {showDetailsModal && selectedAppointment && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
            <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden animate-scale-in">
              <div className="flex justify-between items-center p-8 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Appointment Details</h2>
                  <p className="text-gray-600 mt-1">Review patient and appointment information</p>
                </div>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="p-3 text-gray-400 hover:text-gray-600 hover:bg-white rounded-2xl transition-all duration-200 hover:scale-110"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="p-8 space-y-8 overflow-y-auto max-h-[calc(90vh-180px)]">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <UserCheck className="h-5 w-5 mr-2 text-blue-600" />
                    Patient Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Name</p>
                      <p className="text-sm font-semibold text-gray-900">
  {getPatientName(selectedAppointment)}
</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Email</p>
                      <p className="text-sm font-semibold text-gray-900">
  {getPatientEmail(selectedAppointment)}
</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Phone</p>
                      <p className="text-sm font-semibold text-gray-900">
  {getPatientPhone(selectedAppointment)}
</p>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Calendar className="h-5 w-5 mr-2 text-purple-600" />
                    Appointment Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Date</p>
                      <p className="text-sm font-semibold text-gray-900">{formatDate(selectedAppointment.appointmentDate)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Time</p>
                      <p className="text-sm font-semibold text-gray-900">{formatTime(selectedAppointment.startTime)} - {formatTime(selectedAppointment.endTime)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Type</p>
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-indigo-100 text-indigo-700">
                        {selectedAppointment.appointmentType?.replace('_', ' ')}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Status</p>
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium ${getStatusColor(selectedAppointment.status)}`}>
                        {getStatusIcon(selectedAppointment.status)}
                        <span className="ml-1.5 capitalize">{selectedAppointment.status?.replace('_', ' ')}</span>
                      </span>
                    </div>
                    {selectedAppointment.department && (
                      <div>
                        <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Department</p>
                        <p className="text-sm font-semibold text-gray-900">{selectedAppointment.department}</p>
                      </div>
                    )}
                    {selectedAppointment.doctorSpecialization && (
                      <div>
                        <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Specialization</p>
                        <p className="text-sm font-semibold text-gray-900">{selectedAppointment.doctorSpecialization}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Activity className="h-5 w-5 mr-2 text-green-600" />
                    Medical Information
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-2">Reason for Visit</p>
                      <p className="text-sm text-gray-900 bg-white rounded-lg p-3 border border-green-200">{selectedAppointment.reason}</p>
                    </div>
                    {selectedAppointment.symptoms?.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-2">Symptoms</p>
                        <div className="flex flex-wrap gap-2">
                          {selectedAppointment.symptoms.map((symptom, index) => (
                            <span key={index} className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
                              {symptom}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {selectedAppointment.notes && (
                      <div>
                        <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-2">Additional Notes</p>
                        <p className="text-sm text-gray-900 bg-white rounded-lg p-3 border border-green-200">{selectedAppointment.notes}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
                  <div className="flex flex-wrap gap-3">
                    {['scheduled', 'confirmed'].includes(selectedAppointment.status) && (
                      <>
                        <button
                          onClick={() => {
                            handleStatusChange(selectedAppointment._id, 'confirmed')
                            setShowDetailsModal(false)
                          }}
                          className="inline-flex items-center px-4 py-2.5 border border-emerald-300 rounded-lg text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                          disabled={selectedAppointment.status === 'confirmed'}
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Confirm Appointment
                        </button>
                        <button
                          onClick={() => {
                            handleOpenCompleteModal(selectedAppointment)
                            setShowDetailsModal(false)
                          }}
                          className="inline-flex items-center px-4 py-2.5 border border-blue-300 rounded-lg text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                          disabled={selectedAppointment.status === 'completed'}
                        >
                          <Check className="h-4 w-4 mr-2" />
                          Mark as Complete
                        </button>
                        <button
                          onClick={() => handleOpenCancelModal(selectedAppointment)}
                          className="inline-flex items-center px-4 py-2.5 border border-red-300 rounded-lg text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Cancel Appointment
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => {
                        handleOpenMedicalRecords(selectedAppointment)
                        setShowDetailsModal(false)
                      }}
                      className="inline-flex items-center px-4 py-2.5 border border-purple-300 rounded-lg text-sm font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                    >
                      <FileText className="h-4 w-4 mr-2" />
                      View Medical Records
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 p-6 border-t bg-gray-50">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Complete Appointment Modal */}
        {showCompleteModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
            <div className="bg-white rounded-3xl shadow-2xl max-w-6xl w-full max-h-[95vh] overflow-hidden animate-scale-in">
              <div className="flex justify-between items-center p-8 border-b bg-gradient-to-r from-green-50 to-emerald-50 sticky top-0 z-10">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Complete Appointment</h2>
                  <p className="text-gray-600 mt-1">Document patient diagnosis, treatment, and follow-up</p>
                </div>
                <button
                  onClick={() => { setShowCompleteModal(false); resetForm(); }}
                  className="p-3 text-gray-400 hover:text-gray-600 hover:bg-white rounded-2xl transition-all duration-200 hover:scale-110"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleSubmitComplete} className="p-8 space-y-8 overflow-y-auto max-h-[calc(95vh-180px)]">
                {/* Patient Information */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <UserCheck className="h-5 w-5 mr-2 text-blue-600" />
                    Patient Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Patient Complaints</label>
                      <textarea
                        value={formData.patientComplaints}
                        onChange={(e) => handleInputChange(null, 'patientComplaints', e.target.value)}
                        rows={3}
                        placeholder="Describe patient's complaints..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Diagnosis */}
                <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-6 border border-orange-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <FileText className="h-5 w-5 mr-2 text-orange-600" />
                    Diagnosis
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Main Problem *</label>
                      <input
                        type="text"
                        value={formData.diagnosis.mainProblem}
                        onChange={(e) => handleInputChange('diagnosis', 'mainProblem', e.target.value)}
                        placeholder="Primary diagnosis"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Symptoms (comma-separated)</label>
                      <input
                        type="text"
                        value={formData.diagnosis.symptoms}
                        onChange={(e) => handleInputChange('diagnosis', 'symptoms', e.target.value)}
                        placeholder="fever, headache, fatigue"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Diagnosis Notes</label>
                      <textarea
                        value={formData.diagnosis.notes}
                        onChange={(e) => handleInputChange('diagnosis', 'notes', e.target.value)}
                        rows={3}
                        placeholder="Additional diagnostic information..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Medications */}
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Pill className="h-5 w-5 mr-2 text-purple-600" />
                    Medications
                    {formData.treatment.medications.length > 0 && (
                      <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                        {formData.treatment.medications.length}
                      </span>
                    )}
                  </h3>

                  {/* Current Medications List */}
                  {formData.treatment.medications.length > 0 && (
                    <div className="mb-6 space-y-3">
                      <h4 className="text-sm font-medium text-gray-700">Current Medications:</h4>
                      {formData.treatment.medications.map((med, index) => (
                        <div key={index} className="flex items-center justify-between bg-white p-4 rounded-lg border border-purple-200">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-purple-100 text-purple-700 text-xs font-bold">
                                {index + 1}
                              </span>
                              <p className="font-semibold text-gray-900">{med.name}</p>
                              <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded">
                                {med.dosage}
                              </span>
                            </div>
                            <div className="ml-9 text-sm text-gray-600">
                              <p><strong>Frequency:</strong> {med.frequency}</p>
                              <p><strong>Duration:</strong> {med.duration}</p>
                              {med.instructions && (
                                <p><strong>Instructions:</strong> {med.instructions}</p>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveMedication(index)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors ml-4"
                            title="Remove medication"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add New Medication Form */}
                  <div className="bg-white p-6 rounded-lg border-2 border-dashed border-purple-300">
                    <h4 className="text-lg font-semibold text-gray-900 mb-4">Add New Medication</h4>
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Medicine Name *</label>
                          <input
                            type="text"
                            value={currentMedication.name}
                            onChange={(e) => setCurrentMedication(prev => ({ ...prev, name: e.target.value }))}
                            placeholder="e.g., Amoxicillin"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Dosage *</label>
                          <select
                            value={currentMedication.dosage}
                            onChange={(e) => setCurrentMedication(prev => ({ ...prev, dosage: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                          >
                            <option value="">Select dosage</option>
                            {dosageOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Frequency *</label>
                          <select
                            value={currentMedication.frequency}
                            onChange={(e) => setCurrentMedication(prev => ({ ...prev, frequency: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                          >
                            <option value="">Select frequency</option>
                            {frequencyOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Duration *</label>
                          <select
                            value={currentMedication.duration}
                            onChange={(e) => setCurrentMedication(prev => ({ ...prev, duration: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                          >
                            <option value="">Select duration</option>
                            {durationOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Instructions (optional)</label>
                        <textarea
                          value={currentMedication.instructions}
                          onChange={(e) => setCurrentMedication(prev => ({ ...prev, instructions: e.target.value }))}
                          rows={2}
                          placeholder="e.g., Take after meals with water"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500 resize-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleAddMedication}
                        className="w-full inline-flex items-center justify-center px-4 py-3 border border-purple-300 rounded-lg text-sm font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Medication to List
                      </button>
                    </div>
                  </div>
                </div>

                {/* Treatment & Procedures */}
                <div className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-2xl p-6 border border-cyan-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Stethoscope className="h-5 w-5 mr-2 text-cyan-600" />
                    Treatment & Procedures
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Procedures (comma-separated)</label>
                      <input
                        type="text"
                        value={formData.treatment.procedures}
                        onChange={(e) => handleInputChange('treatment', 'procedures', e.target.value)}
                        placeholder="blood test, x-ray, physical therapy"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Recommendations</label>
                      <textarea
                        value={formData.treatment.recommendations}
                        onChange={(e) => handleInputChange('treatment', 'recommendations', e.target.value)}
                        rows={3}
                        placeholder="Lifestyle changes, follow-up tests, etc."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Follow-up */}
                <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-6 border border-amber-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Calendar className="h-5 w-5 mr-2 text-amber-600" />
                    Follow-up Information
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Next Appointment</label>
                      <input
                        type="date"
                        value={formData.followUp.nextAppointment}
                        onChange={(e) => handleInputChange('followUp', 'nextAppointment', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Instructions</label>
                      <textarea
                        value={formData.followUp.instructions}
                        onChange={(e) => handleInputChange('followUp', 'instructions', e.target.value)}
                        rows={2}
                        placeholder="Follow-up instructions for the patient"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500 resize-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Warning Signs (comma-separated)</label>
                      <input
                        type="text"
                        value={formData.followUp.warningSigns}
                        onChange={(e) => handleInputChange('followUp', 'warningSigns', e.target.value)}
                        placeholder="fever above 101°F, severe pain, difficulty breathing"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Doctor's Notes */}
                <div className="bg-gradient-to-br from-gray-50 to-slate-50 rounded-2xl p-6 border border-gray-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Edit3 className="h-5 w-5 mr-2 text-gray-600" />
                    Doctor's Notes
                  </h3>
                  <textarea
                    value={formData.doctorNotes}
                    onChange={(e) => handleInputChange(null, 'doctorNotes', e.target.value)}
                    rows={4}
                    placeholder="Additional observations, recommendations, or important notes..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-gray-500 focus:border-gray-500 resize-none"
                  />
                </div>

                {/* Submit Actions */}
                <div className="flex justify-end gap-3 pt-6 border-t">
                  <button
                    type="button"
                    onClick={() => { setShowCompleteModal(false); resetForm(); }}
                    className="px-6 py-3 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createMedicalRecordMutation.isLoading}
                    className="inline-flex items-center px-8 py-3 border border-transparent rounded-xl text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md transition-all duration-200"
                  >
                    {createMedicalRecordMutation.isLoading ? (
                      <>
                        <LoadingSpinner size="sm" />
                        <span className="ml-2">Creating Record...</span>
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Save & Complete Appointment
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Cancel Appointment Modal */}
        {showCancelModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full animate-scale-in">
              <div className="flex justify-between items-center p-6 border-b bg-gradient-to-r from-red-50 to-pink-50">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Cancel Appointment</h2>
                  <p className="text-gray-600 mt-1">This will notify the patient</p>
                </div>
                <button
                  onClick={() => { setShowCancelModal(false); setCancelReason(''); }}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-white rounded-xl transition-all duration-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Reason for Cancellation *</label>
                  <textarea
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    rows={4}
                    placeholder="Enter reason for cancellation (this will be sent to the patient)..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none"
                    required
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <button
                    onClick={() => { setShowCancelModal(false); setCancelReason(''); }}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmCancel}
                    disabled={!cancelReason.trim()}
                    className="inline-flex items-center px-6 py-2 border border-transparent rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Confirm Cancellation
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Medical Records Modal */}
        {showMedicalRecordsModal && selectedAppointment && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
            <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden animate-scale-in">
              <div className="flex justify-between items-center p-8 border-b bg-gradient-to-r from-purple-50 to-pink-50">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Medical Records</h2>
                 <p className="text-gray-600 mt-1">
  {getPatientName(selectedAppointment)} - Full medical history
</p>
                </div>
                <button
                  onClick={() => setShowMedicalRecordsModal(false)}
                  className="p-3 text-gray-400 hover:text-gray-600 hover:bg-white rounded-2xl transition-all duration-200 hover:scale-110"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="p-8 space-y-6 overflow-y-auto max-h-[calc(90vh-180px)]">
                {/* In a real app, this would fetch from the medical records API */}
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <FileText className="h-5 w-5 mr-2 text-purple-600" />
                    Patient Medical History
                  </h3>
                  <div className="space-y-4">
                    <div className="bg-white rounded-lg p-4 border border-purple-200">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-gray-900">Previous Consultation</h4>
                        <span className="text-xs text-gray-500">2 weeks ago</span>
                      </div>
                      <p className="text-sm text-gray-600">Diagnosis: Upper respiratory infection</p>
                      <p className="text-sm text-gray-600">Medications: Amoxicillin 500mg, 3x daily for 7 days</p>
                    </div>
                    <div className="bg-white rounded-lg p-4 border border-purple-200">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-gray-900">Follow-up Visit</h4>
                        <span className="text-xs text-gray-500">1 month ago</span>
                      </div>
                      <p className="text-sm text-gray-600">Diagnosis: Hypertension follow-up</p>
                      <p className="text-sm text-gray-600">Medications: Lisinopril 10mg, once daily</p>
                    </div>
                    <div className="bg-white rounded-lg p-4 border border-purple-200">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-gray-900">Annual Checkup</h4>
                        <span className="text-xs text-gray-500">6 months ago</span>
                      </div>
                      <p className="text-sm text-gray-600">Routine examination - all normal</p>
                      <p className="text-sm text-gray-600">Vaccinations updated</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 p-6 border-t bg-gray-50">
                <button
                  onClick={() => setShowMedicalRecordsModal(false)}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stats Modal */}
        {showStatsModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
            <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden animate-scale-in">
              <div className="flex justify-between items-center p-6 border-b bg-gradient-to-r from-purple-50 to-indigo-50">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Appointment Statistics</h2>
                  <p className="text-gray-600 mt-1">Breakdown by category</p>
                </div>
                <button
                  onClick={() => setShowStatsModal(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-white rounded-xl transition-all duration-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-150px)]">
                {/* By Department */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <MapPin className="h-5 w-5 mr-2 text-blue-600" />
                    By Department
                  </h3>
                  <div className="space-y-2">
                    {Object.entries(stats.byDepartment).length > 0 ? (
                      Object.entries(stats.byDepartment).map(([dept, count]) => (
                        <div key={dept} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="text-sm font-medium text-gray-700">{dept}</span>
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-700">
                            {count}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 text-center py-4">No department data</p>
                    )}
                  </div>
                </div>

                {/* By Specialization */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Stethoscope className="h-5 w-5 mr-2 text-green-600" />
                    By Specialization
                  </h3>
                  <div className="space-y-2">
                    {Object.entries(stats.bySpecialization).length > 0 ? (
                      Object.entries(stats.bySpecialization).map(([spec, count]) => (
                        <div key={spec} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="text-sm font-medium text-gray-700">{spec}</span>
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700">
                            {count}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 text-center py-4">No specialization data</p>
                    )}
                  </div>
                </div>

                {/* By Type */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Calendar className="h-5 w-5 mr-2 text-purple-600" />
                    By Appointment Type
                  </h3>
                  <div className="space-y-2">
                    {Object.entries(stats.byType).length > 0 ? (
                      Object.entries(stats.byType).map(([type, count]) => (
                        <div key={type} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="text-sm font-medium text-gray-700 capitalize">{type.replace('_', ' ')}</span>
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-700">
                            {count}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 text-center py-4">No type data</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 p-6 border-t bg-gray-50">
                <button
                  onClick={() => setShowStatsModal(false)}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default DoctorAppointments