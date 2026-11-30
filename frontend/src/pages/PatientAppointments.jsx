import React, { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { useAuth } from '../contexts/AuthContext'
import {
  Calendar,
  Plus,
  Search,
  Clock,
  CheckCircle,
  AlertCircle,
  UserCheck,
  MapPin,
  Phone,
  Pill,
  X,
  Download,
  CreditCard,
  Filter,
  ChevronDown,
  ChevronUp,
  Stethoscope,
  FileText,
  DollarSign,
  Star,
  Zap,
  Shield,
  Bell,
  ArrowRight,
  Calendar as CalendarIcon,
  TrendingUp,
  Heart,
  Trash2,
  Building2,
  Briefcase,
  LayoutList,
  Pill as PillIcon,
  MessageSquare
} from 'lucide-react'
import { appointmentsAPI, medicalRecordsAPI, doctorsAPI } from '../services/api'
import toast from 'react-hot-toast'
import jsPDF from 'jspdf'

const PatientAppointments = () => {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterType, setFilterType] = useState('all')
  const [filterDate, setFilterDate] = useState('')
  const [selectedMedicineRecord, setSelectedMedicineRecord] = useState(null)
  const [showMedicineModal, setShowMedicineModal] = useState(false)
  const [expandedAppointments, setExpandedAppointments] = useState(new Set())
  const [showFilters, setShowFilters] = useState(false)
  const [activeTab, setActiveTab] = useState('today')
  const [deleteConfirmId, setDeleteConfirmId] = useState(null)
  const [cancelConfirmId, setCancelConfirmId] = useState(null)
  const receiptRef = useRef()

  // For book appointment flow
  const [showBookFlow, setShowBookFlow] = useState(false)
  const [bookStep, setBookStep] = useState('department') // department -> specialization -> doctor
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [selectedSpecialization, setSelectedSpecialization] = useState('')
  const [availableDoctors, setAvailableDoctors] = useState([])
  const [selectedDoctorForBooking, setSelectedDoctorForBooking] = useState(null)
  const [showDoctorDetailModal, setShowDoctorDetailModal] = useState(false)

  const { data: appointmentsData, isLoading: loadingAppointments, error: appointmentsError, refetch: refetchAppointments } = useQuery(
    'patient-appointments',
    () => appointmentsAPI.getAll(),
    { enabled: !!user }
  )

  const { data: medicalRecordsData, isLoading: loadingRecords } = useQuery(
    'patient-medical-records',
    () => medicalRecordsAPI.getByPatient(user?._id),
    { enabled: !!user?._id }
  )

  const { data: doctorsData } = useQuery(
    'doctors-for-booking',
    () => doctorsAPI.getAll(),
    { enabled: showBookFlow }
  )

  const allAppointments = appointmentsData?.data?.data?.appointments ||
                           appointmentsData?.data?.appointments || []

  const patientAppointments = allAppointments.filter(apt => {
    const aptPatientId = apt.patientId?._id || apt.patientId
    return aptPatientId?.toString() === user?._id?.toString()
  })

  const medicalRecords = medicalRecordsData?.data?.data?.medicalRecords ||
                         medicalRecordsData?.data?.medicalRecords || []

  const allDoctors = doctorsData?.data?.data?.doctors ||
                     doctorsData?.data?.doctors ||
                     doctorsData?.data || []

  const medicineRecordMap = {}
  medicalRecords
    .filter(record => record.recordType === 'medicine' && record.appointmentId)
    .forEach(record => {
      medicineRecordMap[record.appointmentId] = record
    })

  // Filter and sort appointments
  const filteredAppointments = patientAppointments
    .filter(apt => {
      const matchesSearch =
        (apt.doctorName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (apt.reason || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (apt.appointmentType || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (apt.doctorSpecialization || '').toLowerCase().includes(searchTerm.toLowerCase())

      const matchesStatus = filterStatus === 'all' || apt.status === filterStatus
      const matchesType = filterType === 'all' || apt.appointmentType === filterType
      const matchesDate = !filterDate || apt.appointmentDate.split('T')[0] === filterDate
      return matchesSearch && matchesStatus && matchesType && matchesDate
    })
    .sort((a, b) => new Date(b.appointmentDate) - new Date(a.appointmentDate))

  // Categorize appointments
  const today = new Date().toISOString().split('T')[0]
  const todayAppointments = filteredAppointments.filter(apt =>
    apt.appointmentDate.split('T')[0] === today && ['scheduled', 'confirmed'].includes(apt.status)
  )
  const upcomingAppointments = filteredAppointments.filter(apt => {
    const aptDate = apt.appointmentDate.split('T')[0]
    return aptDate > today && ['scheduled', 'confirmed'].includes(apt.status)
  })
  const completedAppointments = filteredAppointments.filter(apt => apt.status === 'completed')
  const cancelledAppointments = filteredAppointments.filter(apt => apt.status === 'cancelled')
  const noShowAppointments = filteredAppointments.filter(apt => apt.status === 'no_show')

  // Stats for tabs
  const tabStats = {
    today: todayAppointments.length,
    upcoming: upcomingAppointments.length,
    completed: completedAppointments.length,
    all: filteredAppointments.length
  }

  const displayAppointments = activeTab === 'today' ? todayAppointments :
                              activeTab === 'upcoming' ? upcomingAppointments :
                              activeTab === 'completed' ? completedAppointments :
                              filteredAppointments

  // Book appointment flow - filter doctors based on selection
  useEffect(() => {
    if (showBookFlow) {
      let filtered = allDoctors.filter(d => d.isActive)
      if (selectedDepartment) {
        filtered = filtered.filter(d => d.department === selectedDepartment)
      }
      if (selectedSpecialization) {
        filtered = filtered.filter(d => d.specialization === selectedSpecialization)
      }
      setAvailableDoctors(filtered)
    }
  }, [selectedDepartment, selectedSpecialization, showBookFlow, allDoctors])

  // Get unique departments and specializations
  const departments = [...new Set(allDoctors.map(d => d.department).filter(Boolean))].sort()
  const specializations = [...new Set(allDoctors.map(d => d.specialization).filter(Boolean))].sort()

  const toggleAppointmentExpansion = (appointmentId) => {
    const newExpanded = new Set(expandedAppointments)
    if (newExpanded.has(appointmentId)) {
      newExpanded.delete(appointmentId)
    } else {
      newExpanded.add(appointmentId)
    }
    setExpandedAppointments(newExpanded)
  }

  const getStatusConfig = (status) => {
    const configs = {
      scheduled: { color: 'bg-blue-50 text-blue-700 border-blue-200', icon: <Clock className="h-4 w-4" /> },
      confirmed: { color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: <CheckCircle className="h-4 w-4" /> },
      completed: { color: 'bg-green-50 text-green-700 border-green-200', icon: <CheckCircle className="h-4 w-4" /> },
      cancelled: { color: 'bg-red-50 text-red-700 border-red-200', icon: <AlertCircle className="h-4 w-4" /> },
      no_show: { color: 'bg-amber-50 text-amber-700 border-amber-200', icon: <AlertCircle className="h-4 w-4" /> }
    }
    return configs[status] || configs.scheduled
  }

  const cancelAppointmentMutation = useMutation(
    (appointmentId) => appointmentsAPI.cancel(appointmentId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('patient-appointments')
        toast.success('Appointment cancelled successfully')
        setCancelConfirmId(null)
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to cancel appointment')
        setCancelConfirmId(null)
      }
    }
  )

  const deleteAppointmentMutation = useMutation(
    (appointmentId) => appointmentsAPI.delete(appointmentId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('patient-appointments')
        toast.success('Appointment deleted successfully')
        setDeleteConfirmId(null)
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to delete appointment')
        setDeleteConfirmId(null)
      }
    }
  )

  const handleCancelAppointment = (appointmentId) => {
    setCancelConfirmId(appointmentId)
  }

  const confirmCancel = () => {
    if (cancelConfirmId) {
      cancelAppointmentMutation.mutate(cancelConfirmId)
    }
  }

  const cancelCancel = () => {
    setCancelConfirmId(null)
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

  const handleViewMedicine = (record) => {
    setSelectedMedicineRecord(record)
    setShowMedicineModal(true)
  }

  const handleDownloadReceipt = () => {
    try {
      const doc = new jsPDF()
      const appointment = patientAppointments.find(a => a._id === selectedMedicineRecord.appointmentId)
      const fee = appointment?.consultationFee || '0.00'

      doc.setFillColor(59, 130, 246)
      doc.rect(0, 0, 210, 40, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(20)
      doc.text('MediCare Clinic', 105, 20, { align: 'center' })
      doc.setFontSize(10)
      doc.text('123 Health Street, Colombo, Sri Lanka', 105, 28, { align: 'center' })
      doc.text('Phone: +94 11 234 5678', 105, 34, { align: 'center' })

      doc.setTextColor(0, 0, 0)
      doc.setFontSize(12)
      doc.text('Patient:', 14, 55)
      doc.text(`${user?.firstName} ${user?.lastName}`, 50, 55)

      doc.text('Doctor:', 14, 62)
      doc.text(
        `Dr. ${selectedMedicineRecord.doctorId?.firstName} ${selectedMedicineRecord.doctorId?.lastName}`,
        50, 62
      )

      doc.setFontSize(14)
      doc.text('Financial Details', 14, 75)
      doc.setFontSize(11)
      doc.text('Consultation Fee:', 14, 85)
      doc.text(`$${fee}`, 180, 85, { align: 'right' })
      doc.text('Total Paid:', 14, 92)
      doc.text(`$${fee}`, 180, 92, { align: 'right' })
      doc.text('Status:', 14, 99)
      doc.text('Paid', 180, 99, { align: 'right' })

      let yPos = 114
      doc.text('Prescribed Medications', 14, yPos)
      yPos += 10

      if (selectedMedicineRecord.treatment?.medications?.length > 0) {
        selectedMedicineRecord.treatment.medications.forEach(med => {
          doc.setFontSize(11)
          doc.text(`${med.name} — ${med.dosage}`, 14, yPos)
          yPos += 6
          doc.setFontSize(10)
          doc.text(`${med.frequency} for ${med.duration}`, 20, yPos)
          yPos += 8
        })
      } else {
        doc.text('No medications prescribed.', 14, yPos)
        yPos += 10
      }

      doc.setFontSize(10)
      doc.text(`Generated on ${new Date().toLocaleDateString()}`, 105, yPos + 20, { align: 'center' })
      doc.text('Thank you for choosing MediCare Clinic!', 105, yPos + 26, { align: 'center' })

      doc.save(`medicine_receipt_${selectedMedicineRecord._id}.pdf`)
    } catch (error) {
      console.error('PDF error:', error)
      toast.error('Failed to generate receipt')
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const formatShortDate = (dateString) => {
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

  const isAppointmentUpcoming = (appointmentDate) => {
    return new Date(appointmentDate) >= new Date()
  }

  const isLoading = loadingAppointments || loadingRecords

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading your appointments...</p>
        </div>
      </div>
    )
  }

  if (appointmentsError) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-20">
        <div className="bg-white rounded-3xl shadow-xl p-8 max-w-md text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h3 className="text-2xl font-bold text-red-800 mb-2">Error Loading Appointments</h3>
          <p className="text-red-600 mb-6">
            {appointmentsError.response?.data?.message || 'Failed to load appointments.'}
          </p>
          <button
            onClick={() => refetchAppointments()}
            className="bg-red-500 hover:bg-red-600 text-white px-8 py-3 rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  // Book appointment flow handlers
  const handleStartBooking = () => {
    setShowBookFlow(true)
    setBookStep('department')
    setSelectedDepartment('')
    setSelectedSpecialization('')
    setSelectedDoctorForBooking(null)
  }

  const handleDepartmentSelect = (dept) => {
    setSelectedDepartment(dept)
    setSelectedSpecialization('')
    setBookStep('specialization')
  }

  const handleSpecializationSelect = (spec) => {
    setSelectedSpecialization(spec)
    setBookStep('doctor')
  }

  const handleDoctorSelect = (doctor) => {
    setSelectedDoctorForBooking(doctor)
    setShowDoctorDetailModal(true)
  }

  const handleBookWithDoctor = () => {
    if (selectedDoctorForBooking) {
      setShowBookFlow(false)
      setShowDoctorDetailModal(false)
      // Navigate to book appointment with doctor pre-selected
      window.location.href = `/book-appointment?doctorId=${selectedDoctorForBooking._id}`
    }
  }

  const closeBookFlow = () => {
    setShowBookFlow(false)
    setShowDoctorDetailModal(false)
    setBookStep('department')
    setSelectedDepartment('')
    setSelectedSpecialization('')
    setSelectedDoctorForBooking(null)
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-1 sm:px-1.5 lg:px-2">

        {/* Enhanced Header */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-4 mb-4">
                <div>
                  <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    My Appointments
                  </h1>
                  <p className="text-gray-600 mt-2 text-lg">Manage your healthcare journey with ease</p>
                </div>
              </div>
            </div>

            {/* Book Appointment Button - Right Side */}
            <button
              onClick={handleStartBooking}
              className="mt-4 lg:mt-0 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200 flex items-center space-x-2"
            >
              <Plus className="h-5 w-5" />
              <span>Book Appointment</span>
            </button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-sm border border-white p-6 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            {/* Search Bar - Left Side */}
            <div className="flex-1 max-w-2xl">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by doctor, reason, type, or specialization..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-gray-50/50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-lg placeholder-gray-400"
                />
              </div>
            </div>

            {/* Dropdown Filters - Right Side */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative">
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="appearance-none px-4 py-3 pr-10 bg-gray-50/50 border border-gray-200 rounded-2xl text-sm font-medium text-gray-700 hover:bg-gray-100/50 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 cursor-pointer min-w-[180px]"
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
                  className="appearance-none px-4 py-3 pr-10 bg-gray-50/50 border border-gray-200 rounded-2xl text-sm font-medium text-gray-700 hover:bg-gray-100/50 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 cursor-pointer min-w-[180px]"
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
                  className="appearance-none px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-2xl text-sm font-medium text-gray-700 hover:bg-gray-100/50 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 cursor-pointer min-w-[180px]"
                />
              </div>

              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center justify-center px-6 py-3 bg-white border border-gray-200 rounded-2xl hover:border-gray-300 transition-all duration-200 font-medium"
              >
                <Filter className="h-5 w-5 mr-2" />
                More Filters
                {showFilters ? <ChevronUp className="h-4 w-4 ml-1" /> : <ChevronDown className="h-4 w-4 ml-1" />}
              </button>
            </div>
          </div>

          {/* Additional Filters */}
          {showFilters && (
            <div className="mt-6 pt-6 border-t border-gray-200 animate-slide-down">
              <div className="flex flex-wrap gap-3">
                {[
                  { value: 'all', label: 'All Appointments', icon: <Calendar className="h-4 w-4" /> },
                  { value: 'today', label: 'Today', icon: <CalendarIcon className="h-4 w-4" /> },
                  { value: 'this_week', label: 'This Week', icon: <Calendar className="h-4 w-4" /> },
                  { value: 'this_month', label: 'This Month', icon: <Calendar className="h-4 w-4" /> },
                ].map(({ value, label, icon }) => (
                  <button
                    key={value}
                    onClick={() => {
                      if (value === 'today') {
                        setFilterDate(today)
                      } else if (value === 'this_week') {
                        const nextWeek = new Date()
                        nextWeek.setDate(nextWeek.getDate() + 7)
                        setFilterDate('')
                        // Would need custom logic for week
                      } else if (value === 'this_month') {
                        // Month filter
                      } else {
                        setFilterDate('')
                      }
                    }}
                    className={`flex items-center px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                      filterDate === today && value === 'today' || (!filterDate && value === 'all')
                        ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg'
                        : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 shadow-sm'
                    }`}
                  >
                    {icon}
                    <span className="ml-2">{label}</span>
                  </button>
                ))}
                {(searchTerm || filterStatus !== 'all' || filterType !== 'all' || filterDate) && (
                  <button
                    onClick={() => { setSearchTerm(''); setFilterStatus('all'); setFilterType('all'); setFilterDate(''); }}
                    className="flex items-center px-4 py-2 rounded-xl font-medium text-blue-600 hover:text-blue-700 transition-colors bg-blue-50"
                  >
                    <X className="h-4 w-4 mr-1" />
                    Clear All
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-sm border border-white p-2 mb-6">
          <div className="flex">
            {[
              { id: 'today', label: "Today's", icon: <CalendarIcon className="h-4 w-4" /> },
              { id: 'upcoming', label: 'Upcoming', icon: <Calendar className="h-4 w-4" /> },
              { id: 'completed', label: 'Completed', icon: <CheckCircle className="h-4 w-4" /> },
              { id: 'all', label: 'All', icon: <LayoutList className="h-4 w-4" /> }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center space-x-2 px-4 py-3 rounded-2xl font-medium text-sm transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tabStats[tab.id] > 0 && (
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    activeTab === tab.id
                      ? 'bg-blue-100 text-blue-600'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {tabStats[tab.id]}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Appointments List */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-sm border border-white overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                {activeTab === 'today' ? "Today's Appointments" :
                 activeTab === 'upcoming' ? 'Upcoming Appointments' :
                 activeTab === 'completed' ? 'Completed Appointments' :
                 'All Appointments'}
                <span className="text-gray-500 ml-2">({displayAppointments.length})</span>
              </h2>
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <Shield className="h-5 w-5 text-green-500" />
                <span>Your data is secure and encrypted</span>
              </div>
            </div>
          </div>

          {displayAppointments.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {displayAppointments.map((appointment) => {
                const medicineRecord = medicineRecordMap[appointment._id]
                const isExpanded = expandedAppointments.has(appointment._id)
                const statusConfig = getStatusConfig(appointment.status)
                const isUpcoming = isAppointmentUpcoming(appointment.appointmentDate)

                return (
                  <div
                    key={appointment._id}
                    className={`px-6 py-5 transition-all duration-300 hover:bg-gray-50/50 ${
                      isExpanded ? 'bg-blue-50/30' : ''
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex items-start space-x-4 flex-1 min-w-0" onClick={() => toggleAppointmentExpansion(appointment._id)} style={{ cursor: 'pointer' }}>
                        <div className="relative flex-shrink-0">
                          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg ${
                            activeTab === 'today' ? 'bg-blue-100' :
                            activeTab === 'upcoming' ? 'bg-green-100' :
                            activeTab === 'completed' ? 'bg-gray-100' :
                            'bg-purple-100'
                          }`}>
                            {activeTab === 'today' ? <CalendarIcon className="h-7 w-7 text-blue-600" /> :
                             activeTab === 'upcoming' ? <Calendar className="h-7 w-7 text-green-600" /> :
                             activeTab === 'completed' ? <CheckCircle className="h-7 w-7 text-gray-600" /> :
                             <FileText className="h-7 w-7 text-purple-600" />}
                          </div>
                          {isUpcoming && appointment.status === 'scheduled' && (
                            <div className="absolute -top-2 -right-2">
                              <div className="bg-amber-500 text-white text-xs px-2 py-1 rounded-full font-medium animate-pulse">
                                Soon
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <div className="flex items-center space-x-3 mb-2">
                                <h3 className="text-lg font-bold text-gray-900 truncate">
                                  Dr. {appointment.doctorName}
                                </h3>
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 flex-shrink-0">
                                  {appointment.doctorSpecialization}
                                </span>
                              </div>
                              <p className="text-base text-gray-600 truncate">
                                {appointment.reason}
                              </p>
                            </div>
                            <div className="flex items-center space-x-2 flex-shrink-0">
                              <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-semibold border-2 ${statusConfig.color}`}>
                                {statusConfig.icon}
                                <span className="ml-2 capitalize">{appointment.status.replace('_', ' ')}</span>
                              </span>
                              {appointment.status === 'cancelled' && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleDeleteAppointment(appointment._id); }}
                                  className="group h-9 w-9 rounded-xl border-2 border-red-200 bg-red-50 flex items-center justify-center text-red-500 hover:text-white hover:bg-red-500 hover:border-red-500 transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105"
                                  title="Delete appointment"
                                >
                                  <Trash2 className="h-4 w-4 group-hover:scale-110 transition-transform" />
                                </button>
                              )}
                              <button
                                onClick={(e) => { e.stopPropagation(); toggleAppointmentExpansion(appointment._id); }}
                                className="h-9 w-9 rounded-xl border border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:border-gray-300 transition-all duration-200"
                              >
                                {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                            <div className="flex items-center text-sm text-gray-700">
                              <CalendarIcon className="h-4 w-4 mr-2 text-blue-500" />
                              <div>
                                <span className="font-semibold">{formatShortDate(appointment.appointmentDate)}</span>
                                <div className="flex items-center space-x-2 text-xs text-gray-500">
                                  <Clock className="h-3.5 w-3.5" />
                                  <span>{formatTime(appointment.startTime)} - {formatTime(appointment.endTime)}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center text-sm text-gray-700">
                              <MapPin className="h-4 w-4 mr-2 text-purple-500" />
                              <div>
                                <span className="font-semibold">{appointment.location || 'Main Clinic'}</span>
                                <p className="text-xs text-gray-500">Room {appointment.room || 'TBD'}</p>
                              </div>
                            </div>
                            <div className="flex items-center text-sm text-gray-700">
                              <Building2 className="h-4 w-4 mr-2 text-gray-500" />
                              <span className="font-semibold">{appointment.appointmentType}</span>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="space-y-5 mt-5 pl-4 border-l-4 border-blue-300 bg-white/50 rounded-2xl p-5 animate-slide-down">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="space-y-4">
                                  <div className="flex items-center text-sm">
                                    <DollarSign className="h-5 w-5 mr-2 text-green-500" />
                                    <div>
                                      <span className="font-semibold text-gray-700">Consultation Fee</span>
                                      <p className="text-xl font-bold text-green-600">${appointment.consultationFee || '0.00'}</p>
                                      <p className={`text-sm font-medium ${appointment.paymentStatus ? 'text-green-600' : 'text-amber-600'}`}>
                                        {appointment.paymentStatus ? 'Payment Completed' : 'Payment Pending'}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="space-y-2">
                                    <p className="text-sm">
                                      <span className="font-semibold text-gray-700">Appointment Type:</span>{' '}
                                      <span className="text-gray-600 bg-blue-100 px-2 py-1 rounded-full text-xs font-medium">
                                        {appointment.appointmentType}
                                      </span>
                                    </p>
                                    <p className="text-sm">
                                      <span className="font-semibold text-gray-700">Reason:</span>{' '}
                                      <span className="text-gray-600">{appointment.reason}</span>
                                    </p>
                                    {appointment.symptoms?.length > 0 && (
                                      <div>
                                        <span className="font-semibold text-gray-700">Symptoms:</span>
                                        <div className="flex flex-wrap gap-2 mt-1">
                                          {appointment.symptoms.map((symptom, index) => (
                                            <span key={index} className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm font-medium">
                                              {symptom}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="space-y-3">
                                  {medicineRecord && (
                                    <button
                                      onClick={(e) => { e.stopPropagation(); handleViewMedicine(medicineRecord); }}
                                      className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-5 py-3 rounded-xl font-semibold text-sm shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center group"
                                    >
                                      <PillIcon className="h-4 w-4 mr-2" />
                                      View Prescription
                                    </button>
                                  )}

                                  {appointment.status === 'scheduled' && (
                                    <button
                                      onClick={(e) => { e.stopPropagation(); handleCancelAppointment(appointment._id); }}
                                      className="w-full border-2 border-red-300 text-red-600 hover:bg-red-50 px-5 py-3 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center"
                                    >
                                      <X className="h-4 w-4 mr-2" />
                                      Cancel Appointment
                                    </button>
                                  )}

                                  {appointment.status === 'confirmed' && (
                                    <button
                                      onClick={(e) => { e.stopPropagation(); handleCancelAppointment(appointment._id); }}
                                      className="w-full border-2 border-amber-300 text-amber-600 hover:bg-amber-50 px-5 py-3 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center"
                                    >
                                      <AlertCircle className="h-4 w-4 mr-2" />
                                      Cancel Appointment
                                    </button>
                                  )}
                                </div>
                              </div>

                              {appointment.notes && (
                                <div className="bg-blue-50 rounded-2xl p-4 border border-blue-200">
                                  <div className="flex items-center mb-2">
                                    <Bell className="h-5 w-5 text-blue-500 mr-2" />
                                    <span className="font-semibold text-blue-900">Doctor's Notes</span>
                                  </div>
                                  <p className="text-blue-800">{appointment.notes}</p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-20">
              <div className="max-w-md mx-auto">
                <div className={`h-24 w-24 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg ${
                  activeTab === 'today' ? 'bg-blue-100' :
                  activeTab === 'upcoming' ? 'bg-green-100' :
                  activeTab === 'completed' ? 'bg-gray-100' :
                  'bg-purple-100'
                }`}>
                  {activeTab === 'today' ? <CalendarIcon className="h-12 w-12 text-blue-500" /> :
                   activeTab === 'upcoming' ? <Calendar className="h-12 w-12 text-green-500" /> :
                   activeTab === 'completed' ? <CheckCircle className="h-12 w-12 text-gray-500" /> :
                   <FileText className="h-12 w-12 text-purple-500" />}
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">
                  {searchTerm || filterStatus !== 'all' || filterType !== 'all' || filterDate ? 'No appointments found' : 'No appointments yet'}
                </h3>
                <p className="text-gray-500 text-lg mb-8">
                  {searchTerm || filterStatus !== 'all' || filterType !== 'all' || filterDate
                    ? 'Try adjusting your search or filter criteria'
                    : 'Start your healthcare journey by booking your first appointment'
                  }
                </p>
                <button
                  onClick={handleStartBooking}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-10 py-4 rounded-2xl font-semibold text-lg shadow-2xl hover:shadow-3xl transition-all duration-300 inline-flex items-center group"
                >
                  <Plus className="h-6 w-6 mr-3" />
                  Book Appointment
                  <ArrowRight className="h-5 w-5 ml-2 transform group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Book Appointment Flow Modal */}
      {showBookFlow && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-scale-in">
            <div className="flex justify-between items-center p-6 border-b border-gray-200 sticky top-0 bg-white z-10 rounded-t-3xl">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl flex items-center justify-center">
                  <Plus className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Book New Appointment</h2>
                  <p className="text-gray-600">Step {bookStep === 'department' ? '1' : bookStep === 'specialization' ? '2' : '3'} of 3</p>
                </div>
              </div>
              <button
                onClick={closeBookFlow}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-8">
              {/* Progress Indicator */}
              <div className="flex items-center justify-center space-x-4">
                <div className={`flex items-center space-x-2 ${bookStep === 'department' || bookStep === 'specialization' || bookStep === 'doctor' ? 'text-blue-600' : 'text-gray-300'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold ${bookStep === 'department' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-500'}`}>1</div>
                  <span className="text-sm font-medium hidden sm:block">Department</span>
                </div>
                <div className={`w-16 h-1 bg-gray-200 ${bookStep === 'specialization' || bookStep === 'doctor' ? 'bg-blue-500' : ''}`}></div>
                <div className={`flex items-center space-x-2 ${bookStep === 'specialization' || bookStep === 'doctor' ? 'text-blue-600' : 'text-gray-300'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold ${bookStep === 'specialization' ? 'bg-blue-600 text-white' : bookStep === 'doctor' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-500'}`}>2</div>
                  <span className="text-sm font-medium hidden sm:block">Specialization</span>
                </div>
                <div className={`w-16 h-1 bg-gray-200 ${bookStep === 'doctor' ? 'bg-blue-500' : ''}`}></div>
                <div className={`flex items-center space-x-2 ${bookStep === 'doctor' ? 'text-blue-600' : 'text-gray-300'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold ${bookStep === 'doctor' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-500'}`}>3</div>
                  <span className="text-sm font-medium hidden sm:block">Doctor</span>
                </div>
              </div>

              {/* Step 1: Department Selection */}
              {bookStep === 'department' && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-6">Select Department</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {departments.map((dept) => (
                      <button
                        key={dept}
                        onClick={() => handleDepartmentSelect(dept)}
                        className="p-5 border-2 border-gray-200 rounded-2xl hover:border-blue-500 hover:bg-blue-50 transition-all duration-200 text-left group"
                      >
                        <Building2 className="h-8 w-8 text-blue-600 mb-3 group-hover:scale-110 transition-transform" />
                        <p className="font-semibold text-gray-900">{dept}</p>
                        <p className="text-sm text-gray-500 mt-1">
                          {allDoctors.filter(d => d.department === dept).length} doctors available
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 2: Specialization Selection */}
              {bookStep === 'specialization' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-gray-900">Select Specialization</h3>
                    <button
                      onClick={() => { setBookStep('department'); setSelectedDepartment(''); }}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center space-x-1"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>Change Department</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {specializations
                      .filter(spec => allDoctors.some(d => d.department === selectedDepartment && d.specialization === spec))
                      .map((spec) => (
                        <button
                          key={spec}
                          onClick={() => handleSpecializationSelect(spec)}
                          className="p-5 border-2 border-gray-200 rounded-2xl hover:border-purple-500 hover:bg-purple-50 transition-all duration-200 text-left group"
                        >
                          <Stethoscope className="h-8 w-8 text-purple-600 mb-3 group-hover:scale-110 transition-transform" />
                          <p className="font-semibold text-gray-900">{spec}</p>
                          <p className="text-sm text-gray-500 mt-1">
                            {allDoctors.filter(d => d.department === selectedDepartment && d.specialization === spec).length} doctors available
                          </p>
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {/* Step 3: Doctor Selection */}
              {bookStep === 'doctor' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-gray-900">Select Doctor</h3>
                    <button
                      onClick={() => { setBookStep('specialization'); setSelectedSpecialization(''); }}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center space-x-1"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>Change Specialization</span>
                    </button>
                  </div>
                  {availableDoctors.length > 0 ? (
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {availableDoctors.map((doctor) => (
                        <button
                          key={doctor._id}
                          onClick={() => handleDoctorSelect(doctor)}
                          className="w-full p-4 border-2 border-gray-200 rounded-2xl hover:border-green-500 hover:bg-green-50 transition-all duration-200 text-left group flex items-center space-x-4"
                        >
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center flex-shrink-0">
                            <span className="text-white font-bold text-lg">
                              {doctor.firstName?.charAt(0)}{doctor.lastName?.charAt(0)}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-gray-900 truncate">Dr. {doctor.firstName} {doctor.lastName}</h4>
                            <p className="text-sm text-gray-600 truncate">{doctor.specialization}</p>
                            <div className="flex items-center space-x-3 mt-1 text-xs text-gray-500">
                              <span className="flex items-center space-x-1">
                                <Building2 className="h-3 w-3" />
                                <span>{doctor.department}</span>
                              </span>
                              <span className="flex items-center space-x-1">
                                <DollarSign className="h-3 w-3" />
                                <span>${doctor.consultationFee || 'N/A'}</span>
                              </span>
                              {doctor.isAvailable && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1"></span>
                                  Available
                                </span>
                              )}
                            </div>
                          </div>
                          <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-blue-600 transition-colors flex-shrink-0" />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <UserCheck className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                      <h4 className="text-lg font-medium text-gray-900 mb-2">No doctors available</h4>
                      <p className="text-gray-500 mb-4">No doctors match your selected department and specialization</p>
                      <button
                        onClick={() => { setBookStep('specialization'); setSelectedSpecialization(''); }}
                        className="text-blue-600 hover:text-blue-700 font-medium"
                      >
                        Back to Specializations
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Doctor Detail Modal for Booking */}
      {showDoctorDetailModal && selectedDoctorForBooking && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto animate-scale-in">
            <div className="flex justify-between items-center p-6 border-b border-gray-200 sticky top-0 bg-white z-10 rounded-t-3xl">
              <div className="flex items-center space-x-4">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
                  <span className="text-white font-bold text-xl">
                    {selectedDoctorForBooking.firstName?.charAt(0)}{selectedDoctorForBooking.lastName?.charAt(0)}
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Dr. {selectedDoctorForBooking.firstName} {selectedDoctorForBooking.lastName}</h3>
                  <p className="text-green-600 font-medium">{selectedDoctorForBooking.specialization}</p>
                </div>
              </div>
              <button
                onClick={() => setShowDoctorDetailModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                {selectedDoctorForBooking.isAvailable && (
                  <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-green-100 text-green-800 border border-green-200">
                    <span className="w-2 h-2 bg-green-500 rounded-full mr-1.5"></span>
                    Available Now
                  </span>
                )}
                <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-blue-100 text-blue-800 border border-blue-200">
                  <Building2 className="h-3.5 w-3.5 mr-1.5" />
                  {selectedDoctorForBooking.department}
                </span>
              </div>

              <div className="space-y-3">
                <div className="flex items-center text-sm text-gray-600">
                  <Award className="h-4 w-4 mr-3 text-blue-500" />
                  <span>{selectedDoctorForBooking.experience ? `${selectedDoctorForBooking.experience} years experience` : 'Experience not specified'}</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <DollarSign className="h-4 w-4 mr-3 text-green-500" />
                  <span className="font-medium">${selectedDoctorForBooking.consultationFee || 'Not specified'}</span>
                  <span className="text-gray-400 ml-1">consultation</span>
                </div>
                {selectedDoctorForBooking.phone && (
                  <div className="flex items-center text-sm text-gray-600">
                    <Phone className="h-4 w-4 mr-3 text-purple-500" />
                    <span>{selectedDoctorForBooking.phone}</span>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-gray-100">
                <h4 className="text-sm font-semibold text-gray-900 mb-3">Book with this doctor</h4>
                <button
                  onClick={handleBookWithDoctor}
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white px-5 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center"
                >
                  <Calendar className="h-5 w-5 mr-2" />
                  Book Appointment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Medicine Receipt Modal */}
      {showMedicineModal && selectedMedicineRecord && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full max-h-[95vh] overflow-hidden animate-scale-in">
            <div className="flex justify-between items-center p-8 border-b border-gray-100 bg-gradient-to-r from-blue-500 to-purple-500 text-white">
              <div>
                <h2 className="text-3xl font-bold">Medical Prescription</h2>
                <p className="text-blue-100 mt-2 text-lg">Complete treatment details and receipt</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleDownloadReceipt}
                  className="bg-white/20 hover:bg-white/30 text-white px-6 py-3 rounded-xl font-semibold text-sm backdrop-blur-sm transition-all duration-200 flex items-center border border-white/30"
                >
                  <Download className="h-5 w-5 mr-2" />
                  Download PDF
                </button>
                <button
                  onClick={() => { setShowMedicineModal(false); setSelectedMedicineRecord(null); }}
                  className="h-12 w-12 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center text-white border border-white/30 transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            <div ref={receiptRef} className="p-8 space-y-8 bg-white overflow-y-auto max-h-[60vh]">
              <div className="text-center border-b border-gray-100 pb-8">
                <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  MediCare Clinic
                </h1>
                <p className="text-gray-600 mt-3 text-lg">Excellence in Healthcare</p>
                <p className="text-gray-500 mt-2">123 Health Street, Colombo, Sri Lanka</p>
                <p className="text-gray-500 text-sm">Phone: +94 11 234 5678 • Email: info@medicare.lk</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-3xl p-6 border border-blue-200">
                  <h3 className="font-semibold text-blue-900 text-lg mb-4 flex items-center">
                    <UserCheck className="h-6 w-6 mr-3" />
                    Patient Information
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <p className="text-blue-800 font-bold text-xl">{user?.firstName} {user?.lastName}</p>
                      <p className="text-blue-700 text-sm">Patient ID: {user?._id?.slice(-8)}</p>
                    </div>
                    <div className="bg-white/50 rounded-xl p-3">
                      <p className="text-blue-800 text-sm">
                        <span className="font-medium">Date of Birth:</span> {user?.dateOfBirth || 'Not specified'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-3xl p-6 border border-purple-200">
                  <h3 className="font-semibold text-purple-900 text-lg mb-4 flex items-center">
                    <Stethoscope className="h-6 w-6 mr-3" />
                    Doctor Information
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <p className="text-purple-800 font-bold text-xl">
                        Dr. {selectedMedicineRecord.doctorId?.firstName} {selectedMedicineRecord.doctorId?.lastName}
                      </p>
                      <p className="text-purple-700 text-sm">{selectedMedicineRecord.doctorId?.specialization}</p>
                    </div>
                    <div className="bg-white/50 rounded-xl p-3">
                      <p className="text-purple-800 text-sm">
                        <span className="font-medium">License:</span> MD-{selectedMedicineRecord.doctorId?._id?.slice(-6) || '000000'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-200">
                <h3 className="font-semibold text-gray-900 text-lg mb-4 flex items-center">
                  <DollarSign className="h-6 w-6 mr-3 text-green-600" />
                  Financial Details
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-gray-600 text-sm">Consultation Fee</p>
                    <p className="text-2xl font-bold text-green-600">${patientAppointments.find(a => a._id === selectedMedicineRecord.appointmentId)?.consultationFee || '0.00'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm">Total Paid</p>
                    <p className="text-2xl font-bold text-green-600">${patientAppointments.find(a => a._id === selectedMedicineRecord.appointmentId)?.consultationFee || '0.00'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm">Status</p>
                    <p className="text-lg font-bold text-green-600">Paid</p>
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm">Date</p>
                    <p className="text-lg font-bold text-gray-900">{formatDate(selectedMedicineRecord.createdAt)}</p>
                  </div>
                </div>
              </div>

              {selectedMedicineRecord.diagnosis && (
                <div className="bg-red-50 rounded-2xl p-6 border border-red-200">
                  <h3 className="font-semibold text-red-900 text-lg mb-4 flex items-center">
                    <Activity className="h-6 w-6 mr-3" />
                    Diagnosis
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <p className="text-red-800 font-medium">Main Problem</p>
                      <p className="text-gray-900">{selectedMedicineRecord.diagnosis.mainProblem}</p>
                    </div>
                    {selectedMedicineRecord.diagnosis.symptoms?.length > 0 && (
                      <div>
                        <p className="text-red-800 font-medium">Symptoms</p>
                        <div className="flex flex-wrap gap-2">
                          {selectedMedicineRecord.diagnosis.symptoms.map((s, i) => (
                            <span key={i} className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">{s}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedMedicineRecord.treatment?.medications?.length > 0 && (
                <div className="bg-green-50 rounded-2xl p-6 border border-green-200">
                  <h3 className="font-semibold text-green-900 text-lg mb-4 flex items-center">
                    <Pill className="h-6 w-6 mr-3" />
                    Prescribed Medications
                  </h3>
                  <div className="space-y-4">
                    {selectedMedicineRecord.treatment.medications.map((med, index) => (
                      <div key={index} className="bg-white rounded-xl p-4 border-2 border-green-200 hover:border-green-300 transition-all duration-200">
                        <div className="flex items-start justify-between mb-3">
                          <p className="font-bold text-gray-900 text-lg">{med.name}</p>
                          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-semibold">{med.dosage}</span>
                        </div>
                        <div className="flex items-center space-x-4 text-gray-600 mb-3">
                          <span className="flex items-center space-x-2"><Clock className="h-4 w-4" /> <span className="text-sm">{med.frequency}</span></span>
                          <span className="flex items-center space-x-2"><Calendar className="h-4 w-4" /> <span className="text-sm">{med.duration}</span></span>
                        </div>
                        {med.instructions && (
                          <div className="text-gray-600 border-t border-green-200 pt-3">
                            <p className="text-sm font-semibold text-gray-700 mb-1">Instructions</p>
                            <p className="text-sm">{med.instructions}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedMedicineRecord.treatment?.procedures?.length > 0 && (
                <div className="bg-purple-50 rounded-2xl p-6 border border-purple-200">
                  <h3 className="font-semibold text-purple-900 text-lg mb-4 flex items-center">
                    <Stethoscope className="h-6 w-6 mr-3" />
                    Procedures
                  </h3>
                  <div className="space-y-2">
                    {selectedMedicineRecord.treatment.procedures.map((proc, i) => (
                      <div key={i} className="flex items-center p-3 bg-white rounded-lg border border-purple-200">
                        <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mr-3">
                          <CheckCircle className="h-4 w-4 text-purple-600" />
                        </div>
                        <span className="text-gray-700">{proc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedMedicineRecord.doctorNotes && (
                <div className="bg-gray-50 rounded-2xl p-6 border border-gray-200">
                  <h3 className="font-semibold text-gray-900 text-lg mb-4 flex items-center">
                    <FileText className="h-6 w-6 mr-3 text-gray-600" />
                    Doctor's Notes
                  </h3>
                  <p className="text-gray-700 leading-relaxed">{selectedMedicineRecord.doctorNotes}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end p-8 border-t border-gray-100 bg-gray-50/50">
              <button
                onClick={() => { setShowMedicineModal(false); setSelectedMedicineRecord(null); }}
                className="bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white px-8 py-3 rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                Close Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Delete Confirmation Dialog */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full mx-4 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200">
            <div className="relative mb-6">
              <div className="absolute inset-0 bg-gradient-to-r from-red-500 to-pink-500 rounded-2xl opacity-10"></div>
              <div className="relative flex items-center justify-center mb-4">
                <div className="w-20 h-20 bg-gradient-to-br from-red-100 to-pink-100 rounded-full flex items-center justify-center shadow-lg border-4 border-white">
                  <Trash2 className="h-10 w-10 text-red-600" />
                </div>
              </div>
              <div className="text-center">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Delete Appointment</h3>
                <p className="text-gray-500 text-sm">This action cannot be undone</p>
              </div>
            </div>

            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 mb-6">
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-amber-800 font-medium text-sm mb-1">Warning</p>
                  <p className="text-amber-700 text-sm leading-relaxed">
                    Are you sure you want to permanently delete this cancelled appointment?
                    This action cannot be undone and the appointment will be removed from your records.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-2xl p-4 mb-6">
              <p className="text-gray-600 text-sm font-medium mb-2">Appointment Details:</p>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <Stethoscope className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-gray-900 font-semibold text-sm">
                    {allAppointments.find(apt => apt._id === deleteConfirmId)?.doctorName || 'Dr. Unknown'}
                  </p>
                  <p className="text-gray-500 text-xs">
                    {allAppointments.find(apt => apt._id === deleteConfirmId)?.appointmentType || 'Consultation'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex space-x-4">
              <button
                onClick={cancelDelete}
                className="flex-1 px-6 py-3 border-2 border-gray-200 text-gray-700 rounded-2xl hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 font-semibold text-sm flex items-center justify-center group"
              >
                <X className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform" />
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleteAppointmentMutation.isLoading}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-2xl hover:from-red-600 hover:to-pink-600 disabled:from-red-300 disabled:to-pink-300 transition-all duration-200 font-semibold text-sm flex items-center justify-center shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none"
              >
                {deleteAppointmentMutation.isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Permanently
                  </>
                )}
              </button>
            </div>

            <div className="mt-6 text-center">
              <p className="text-xs text-gray-400">
                This will permanently remove the appointment from your medical records
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Cancel Confirmation Dialog */}
      {cancelConfirmId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full mx-4 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200">
            <div className="relative mb-6">
              <div className="absolute inset-0 bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl opacity-10"></div>
              <div className="relative flex items-center justify-center mb-4">
                <div className="w-20 h-20 bg-gradient-to-br from-amber-100 to-orange-100 rounded-full flex items-center justify-center shadow-lg border-4 border-white">
                  <AlertCircle className="h-10 w-10 text-amber-600" />
                </div>
              </div>
              <div className="text-center">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Cancel Appointment</h3>
                <p className="text-gray-500 text-sm">This action cannot be undone</p>
              </div>
            </div>

            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 mb-6">
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-amber-800 font-medium text-sm mb-1">Warning</p>
                  <p className="text-amber-700 text-sm leading-relaxed">
                    Are you sure you want to cancel this appointment?
                    This action cannot be undone and the appointment will be marked as cancelled.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-2xl p-4 mb-6">
              <p className="text-gray-600 text-sm font-medium mb-2">Appointment Details:</p>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <Stethoscope className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-gray-900 font-semibold text-sm">
                    {allAppointments.find(apt => apt._id === cancelConfirmId)?.doctorName || 'Dr. Unknown'}
                  </p>
                  <p className="text-gray-500 text-xs">
                    {allAppointments.find(apt => apt._id === cancelConfirmId)?.appointmentType || 'Consultation'}
                  </p>
                  <p className="text-gray-500 text-xs">
                    {allAppointments.find(apt => apt._id === cancelConfirmId)?.appointmentDate ?
                      new Date(allAppointments.find(apt => apt._id === cancelConfirmId).appointmentDate).toLocaleDateString() :
                      'Date not available'
                    }
                  </p>
                </div>
              </div>
            </div>

            <div className="flex space-x-4">
              <button
                onClick={cancelCancel}
                className="flex-1 px-6 py-3 border-2 border-gray-200 text-gray-700 rounded-2xl hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 font-semibold text-sm flex items-center justify-center group"
              >
                <X className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform" />
                Keep Appointment
              </button>
              <button
                onClick={confirmCancel}
                disabled={cancelAppointmentMutation.isLoading}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-2xl hover:from-amber-600 hover:to-orange-600 disabled:from-amber-300 disabled:to-orange-300 transition-all duration-200 font-semibold text-sm flex items-center justify-center shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none"
              >
                {cancelAppointmentMutation.isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                    Cancelling...
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-4 w-4 mr-2" />
                    Cancel Appointment
                  </>
                )}
              </button>
            </div>

            <div className="mt-6 text-center">
              <p className="text-xs text-gray-400">
                The appointment will be marked as cancelled and removed from your schedule
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PatientAppointments