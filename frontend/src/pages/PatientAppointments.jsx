import React, { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { useNavigate } from 'react-router-dom'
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
  XCircle,
  LayoutList,
  MoreVertical
} from 'lucide-react'
import { appointmentsAPI, doctorsAPI, medicalRecordsAPI } from '../services/api'
import toast from 'react-hot-toast'
import jsPDF from 'jspdf'

const PatientAppointments = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterDate, setFilterDate] = useState('')
  const [selectedMedicineRecord, setSelectedMedicineRecord] = useState(null)
  const [showMedicineModal, setShowMedicineModal] = useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = useState(null)
  const [cancelConfirmId, setCancelConfirmId] = useState(null)
  const [showBookAppointmentModal, setShowBookAppointmentModal] = useState(false)
  const [bookStep, setBookStep] = useState('department') // 'department', 'specialization', 'doctor', 'time'
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [selectedSpecialization, setSelectedSpecialization] = useState('')
  const [selectedDoctorId, setSelectedDoctorId] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [appointmentReason, setAppointmentReason] = useState('')
  const [appointmentSymptoms, setAppointmentSymptoms] = useState('')
  const [availableDoctors, setAvailableDoctors] = useState([])
  const [availableSlots, setAvailableSlots] = useState([])
  const receiptRef = useRef()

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
    'doctors',
    () => doctorsAPI.getAll(),
    { enabled: true }
  )

  const allAppointments = appointmentsData?.data?.data?.appointments ||
                         appointmentsData?.data?.appointments || []

  const patientAppointments = allAppointments.filter(apt => {
    const aptPatientId = apt.patientId?._id || apt.patientId
    return aptPatientId?.toString() === user?._id?.toString()
  })

  const medicalRecords = medicalRecordsData?.data?.data?.medicalRecords ||
                         medicalRecordsData?.data?.medicalRecords || []

  const doctors = doctorsData?.data?.data?.doctors ||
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
        (apt.appointmentType || '').toLowerCase().includes(searchTerm.toLowerCase())

      const matchesStatus = filterStatus === 'all' || apt.status === filterStatus
      const matchesDate = !filterDate || apt.appointmentDate.split('T')[0] === filterDate
      return matchesSearch && matchesStatus && matchesDate
    })
    .sort((a, b) => new Date(b.appointmentDate) - new Date(a.appointmentDate))

  // Stats
  const today = new Date().toISOString().split('T')[0]
  const stats = {
    today: patientAppointments.filter(apt => apt.appointmentDate.split('T')[0] === today && ['scheduled', 'confirmed'].includes(apt.status)).length,
    upcoming: patientAppointments.filter(apt => {
      const aptDate = new Date(apt.appointmentDate)
      return aptDate > new Date() && aptDate <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) && ['scheduled', 'confirmed'].includes(apt.status)
    }).length,
    completed: patientAppointments.filter(apt => apt.status === 'completed').length,
    total: patientAppointments.length
  }

  // Get unique departments and specializations from doctors
  const departments = [...new Set(doctors.map(d => d.department || d.departments?.[0]).filter(Boolean))]
  const specializations = [...new Set(doctors.map(d => d.specialization).filter(Boolean))]

  // Update available doctors when department or specialization changes
  useEffect(() => {
    if (selectedDepartment || selectedSpecialization) {
      const filtered = doctors.filter(doc => {
        const deptMatch = !selectedDepartment || doc.department === selectedDepartment || doc.departments?.includes(selectedDepartment)
        const specMatch = !selectedSpecialization || doc.specialization === selectedSpecialization
        return deptMatch && specMatch && doc.isAvailable
      })
      setAvailableDoctors(filtered)
    } else {
      setAvailableDoctors([])
    }
  }, [selectedDepartment, selectedSpecialization, doctors])

  // Fetch available slots when doctor and date are selected
  useEffect(() => {
    if (selectedDoctorId && selectedDate) {
      appointmentsAPI.getAvailability(selectedDoctorId, selectedDate)
        .then(res => {
          setAvailableSlots(res.data.data?.availableSlots || res.data?.availableSlots || [])
        })
        .catch(() => setAvailableSlots([]))
    } else {
      setAvailableSlots([])
    }
  }, [selectedDoctorId, selectedDate])

  // Book appointment mutation
  const bookAppointmentMutation = useMutation(
    (appointmentData) => appointmentsAPI.create(appointmentData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('patient-appointments')
        toast.success('Appointment booked successfully!')
        setShowBookAppointmentModal(false)
        resetBookForm()
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to book appointment')
      }
    }
  )

  // Cancel appointment mutation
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

  // Delete appointment mutation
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

  const formatDateShort = (dateString) => {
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

  const shouldShowPayment = (appointment) => {
    if (appointment.status === 'cancelled') return false
    return !appointment.paymentStatus &&
           ['scheduled', 'confirmed', 'completed'].includes(appointment.status)
  }

  const getStatusConfig = (status) => {
    const configs = {
      scheduled: {
        color: 'bg-blue-50 text-blue-700 border-blue-200',
        icon: <Clock className="h-4 w-4" />,
        gradient: 'from-blue-500 to-cyan-500'
      },
      confirmed: {
        color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: <CheckCircle className="h-4 w-4" />,
        gradient: 'from-emerald-500 to-green-500'
      },
      completed: {
        color: 'bg-green-50 text-green-700 border-green-200',
        icon: <CheckCircle className="h-4 w-4" />,
        gradient: 'from-green-500 to-emerald-500'
      },
      cancelled: {
        color: 'bg-red-50 text-red-700 border-red-200',
        icon: <AlertCircle className="h-4 w-4" />,
        gradient: 'from-red-500 to-pink-500'
      },
      no_show: {
        color: 'bg-amber-50 text-amber-700 border-amber-200',
        icon: <AlertCircle className="h-4 w-4" />,
        gradient: 'from-amber-500 to-orange-500'
      }
    }
    return configs[status] || configs.scheduled
  }

  const openBookAppointmentModal = () => {
    setShowBookAppointmentModal(true)
    setBookStep('department')
    resetBookForm()
  }

  const resetBookForm = () => {
    setSelectedDepartment('')
    setSelectedSpecialization('')
    setSelectedDoctorId('')
    setSelectedDate('')
    setSelectedTime('')
    setAppointmentReason('')
    setAppointmentSymptoms('')
    setAvailableDoctors([])
    setAvailableSlots([])
    setBookStep('department')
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

  const handleDoctorSelect = (doctorId) => {
    setSelectedDoctorId(doctorId)
    setBookStep('time')
  }

  const handleTimeSelect = (time) => {
    setSelectedTime(time)
  }

  const confirmBooking = () => {
    const doctor = doctors.find(d => d._id === selectedDoctorId)
    if (!doctor) return

    const appointmentData = {
      doctorId: selectedDoctorId,
      appointmentDate: selectedDate,
      startTime: selectedTime.split(' - ')[0],
      endTime: selectedTime.split(' - ')[1],
      appointmentType: 'consultation',
      reason: appointmentReason || 'General consultation',
      symptoms: appointmentSymptoms ? appointmentSymptoms.split(',').map(s => s.trim()) : [],
    }

    bookAppointmentMutation.mutate(appointmentData)
  }

  const handleDoctorClickForBooking = (doctor) => {
    setSelectedDepartment(doctor.department || doctor.departments?.[0] || '')
    setSelectedSpecialization(doctor.specialization || '')
    setSelectedDoctorId(doctor._id)
    setBookStep('time')
    setShowBookAppointmentModal(true)
  }

  const isLoading = loadingAppointments || loadingRecords

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center py-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading your appointments...</p>
        </div>
      </div>
    )
  }

  if (appointmentsError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center py-20">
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header with Stats */}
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

              {/* Stats Dashboard - Today's Appointments, Upcoming, Completed, Total */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-4 shadow-sm border border-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Today's Appointments</p>
                      <p className="text-2xl font-bold text-blue-600">{stats.today}</p>
                    </div>
                    <Calendar className="h-8 w-8 text-blue-500" />
                  </div>
                </div>
                <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-4 shadow-sm border border-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Upcoming This Week</p>
                      <p className="text-2xl font-bold text-emerald-600">{stats.upcoming}</p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-emerald-500" />
                  </div>
                </div>
                <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-4 shadow-sm border border-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Completed</p>
                      <p className="text-2xl font-bold text-green-600">{stats.completed}</p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-500" />
                  </div>
                </div>
                <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-4 shadow-sm border border-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Appointments</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                    </div>
                    <Calendar className="h-8 w-8 text-purple-500" />
                  </div>
                </div>
              </div>
            </div>

            {/* Book Appointment Button */}
            <button
              onClick={openBookAppointmentModal}
              className="mt-4 lg:mt-0 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-8 py-4 rounded-2xl font-semibold text-lg shadow-2xl hover:shadow-3xl transition-all duration-300 inline-flex items-center group"
            >
              <Plus className="h-6 w-6 mr-3" />
              Book Appointment
            </button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-sm border border-white p-6 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex-1 max-w-xl lg:max-w-none">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by doctor, reason, or appointment type..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-gray-50/50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-lg placeholder-gray-400"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
              {/* Date Filter */}
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="pl-10 pr-4 py-3 bg-gray-50/50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm"
                />
              </div>

              {/* Status Filter Dropdown */}
              <div className="relative">
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="appearance-none pl-10 pr-10 py-3 bg-gray-50/50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm cursor-pointer"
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

              {/* Clear Filters */}
              {(searchTerm || filterStatus !== 'all' || filterDate) && (
                <button
                  onClick={() => { setSearchTerm(''); setFilterStatus('all'); setFilterDate(''); }}
                  className="px-6 py-3 bg-white border border-gray-200 rounded-2xl hover:border-gray-300 transition-all duration-200 font-medium"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Appointments List */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-sm border border-white overflow-hidden">
          <div className="px-8 py-6 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">
                Your Appointments
                <span className="text-gray-500 ml-2">({filteredAppointments.length})</span>
              </h2>
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <Shield className="h-5 w-5 text-green-500" />
                <span>Your data is secure and encrypted</span>
              </div>
            </div>
          </div>

          {filteredAppointments.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {filteredAppointments.map((appointment) => {
                const medicineRecord = medicineRecordMap[appointment._id]
                const statusConfig = getStatusConfig(appointment.status)
                const isUpcoming = isAppointmentUpcoming(appointment.appointmentDate)
                const showPayment = shouldShowPayment(appointment)

                return (
                  <div
                    key={appointment._id}
                    className="px-8 py-6 transition-all duration-300 hover:bg-gray-50/50"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex items-start space-x-4 flex-1">
                        <div className="relative">
                          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center shadow-lg">
                            <Stethoscope className="h-7 w-7 text-blue-600" />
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
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <div className="flex items-center space-x-3 mb-2">
                                <h3 className="text-xl font-bold text-gray-900">
                                  Dr. {appointment.doctorName}
                                </h3>
                              </div>
                              <p className="text-lg text-gray-600 mb-2">
                                {appointment.doctorSpecialization}
                              </p>
                            </div>
                            <div className="flex items-center space-x-3">
                              <span className={`inline-flex items-center px-4 py-2 rounded-2xl text-sm font-semibold border-2 ${statusConfig.color}`}>
                                {statusConfig.icon}
                                <span className="ml-2 capitalize">{appointment.status.replace('_', ' ')}</span>
                              </span>
                              {appointment.status === 'cancelled' && (
                                <button
                                  onClick={() => handleDeleteAppointment(appointment._id)}
                                  className="group h-10 w-10 rounded-xl border-2 border-red-200 bg-red-50 flex items-center justify-center text-red-500 hover:text-white hover:bg-red-500 hover:border-red-500 transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105"
                                  title="Delete appointment"
                                >
                                  <Trash2 className="h-4 w-4 group-hover:scale-110 transition-transform" />
                                </button>
                              )}
                              <button
                                onClick={() => handleDoctorClickForBooking(appointment)}
                                className="h-10 w-10 rounded-xl border border-gray-200 flex items-center justify-center text-gray-400 hover:text-blue-600 hover:border-blue-300 transition-all duration-200"
                                title="Book again with this doctor"
                              >
                                <LayoutList className="h-5 w-5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div className="flex items-center text-base text-gray-700">
                              <Calendar className="h-5 w-5 mr-3 text-blue-500" />
                              <div>
                                <span className="font-semibold">{formatDateShort(appointment.appointmentDate)}</span>
                                <div className="flex items-center space-x-2 text-sm text-gray-500">
                                  <Clock className="h-4 w-4" />
                                  <span>{formatTime(appointment.startTime)} - {formatTime(appointment.endTime)}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center text-base text-gray-700">
                              <MapPin className="h-5 w-5 mr-3 text-purple-500" />
                              <div>
                                <span className="font-semibold">{appointment.location || 'Main Clinic'}</span>
                                <p className="text-sm text-gray-500">Room {appointment.room || 'TBD'}</p>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                              {appointment.appointmentType?.replace('_', ' ')}
                            </span>
                            <span>{appointment.reason}</span>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-col space-y-3 lg:ml-8 lg:w-48 mt-4 lg:mt-0">
                        {showPayment && (
                          <button
                            onClick={() => window.location.href = `/payment?appointmentId=${appointment._id}`}
                            className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white px-4 py-3 rounded-xl font-semibold text-base shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center"
                          >
                            Complete Payment
                          </button>
                        )}

                        {medicineRecord && (
                          <button
                            onClick={() => handleViewMedicine(medicineRecord)}
                            className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-4 py-3 rounded-xl font-semibold text-base shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center"
                          >
                            <Pill className="h-4 w-4 mr-2" />
                            View Prescription
                          </button>
                        )}

                        {appointment.status === 'scheduled' && (
                          <button
                            onClick={() => handleCancelAppointment(appointment._id)}
                            className="w-full border-2 border-red-300 text-red-600 hover:bg-red-50 px-4 py-3 rounded-xl font-semibold text-base transition-all duration-200 flex items-center justify-center"
                          >
                            <XCircle className="h-4 w-4 mr-2" />
                            Cancel Appointment
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-20">
              <div className="max-w-md mx-auto">
                <div className="h-24 w-24 bg-gradient-to-br from-blue-100 to-purple-100 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <Calendar className="h-12 w-12 text-blue-500" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">
                  {searchTerm || filterStatus !== 'all' || filterDate ? 'No appointments found' : 'No appointments yet'}
                </h3>
                <p className="text-gray-500 text-lg mb-8">
                  {searchTerm || filterStatus !== 'all' || filterDate
                    ? 'Try adjusting your search or filter criteria'
                    : 'Start your healthcare journey by booking your first appointment'
                  }
                </p>
                <button
                  onClick={openBookAppointmentModal}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-10 py-4 rounded-2xl font-semibold text-lg shadow-2xl hover:shadow-3xl transition-all duration-300 inline-flex items-center group"
                >
                  <Plus className="h-6 w-6 mr-3" />
                  Book Your First Appointment
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Book Appointment Modal */}
      {showBookAppointmentModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-scale-in">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gradient-to-r from-blue-500 to-purple-500 text-white">
              <div>
                <h2 className="text-2xl font-bold">Book Appointment</h2>
                <p className="text-blue-100 mt-1">Step {bookStep === 'department' ? 1 : bookStep === 'specialization' ? 2 : bookStep === 'doctor' ? 3 : 4} of 4</p>
              </div>
              <button
                onClick={() => { setShowBookAppointmentModal(false); resetBookForm(); }}
                className="h-10 w-10 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center text-white border border-white/30 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Progress Indicator */}
              <div className="flex items-center justify-between">
                {['department', 'specialization', 'doctor', 'time'].map((step, index) => (
                  <div key={step} className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${
                      ['department', 'specialization', 'doctor', 'time'].indexOf(bookStep) >= index
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 text-gray-500'
                    }`}>
                      {index + 1}
                    </div>
                    <span className={`text-xs mt-1 font-medium ${
                      ['department', 'specialization', 'doctor', 'time'].indexOf(bookStep) >= index
                        ? 'text-blue-600'
                        : 'text-gray-400'
                    }`}>
                      {step.charAt(0).toUpperCase() + step.slice(1)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Step 1: Department Selection */}
              {bookStep === 'department' && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Department</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {departments.map((dept) => (
                      <button
                        key={dept}
                        onClick={() => handleDepartmentSelect(dept)}
                        className="p-4 border-2 border-gray-200 rounded-xl hover:border-blue-400 hover:bg-blue-50 transition-all text-left"
                      >
                        <p className="font-medium text-gray-900">{dept}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 2: Specialization Selection */}
              {bookStep === 'specialization' && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Select Specialization</h3>
                    <button
                      onClick={() => setBookStep('department')}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      Back
                    </button>
                  </div>
                  <p className="text-sm text-gray-500 mb-4">Department: <span className="font-medium">{selectedDepartment}</span></p>
                  <div className="grid grid-cols-2 gap-3">
                    {specializations.filter(spec => {
                      // Filter specializations available in selected department
                      return doctors.some(d =>
                        (d.department === selectedDepartment || d.departments?.includes(selectedDepartment)) &&
                        d.specialization === spec
                      )
                    }).map((spec) => (
                      <button
                        key={spec}
                        onClick={() => handleSpecializationSelect(spec)}
                        className="p-4 border-2 border-gray-200 rounded-xl hover:border-purple-400 hover:bg-purple-50 transition-all text-left"
                      >
                        <p className="font-medium text-gray-900">{spec}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 3: Doctor Selection */}
              {bookStep === 'doctor' && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Select Doctor</h3>
                    <button
                      onClick={() => setBookStep('specialization')}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      Back
                    </button>
                  </div>
                  <p className="text-sm text-gray-500 mb-4">
                    Department: <span className="font-medium">{selectedDepartment}</span> •
                    Specialization: <span className="font-medium">{selectedSpecialization}</span>
                  </p>
                  {availableDoctors.length > 0 ? (
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {availableDoctors.map((doctor) => (
                        <button
                          key={doctor._id}
                          onClick={() => handleDoctorSelect(doctor._id)}
                          className="w-full p-4 border-2 border-gray-200 rounded-xl hover:border-blue-400 hover:bg-blue-50 transition-all text-left"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white font-semibold">
                              {doctor.firstName?.charAt(0)}{doctor.lastName?.charAt(0)}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">Dr. {doctor.firstName} {doctor.lastName}</p>
                              <p className="text-sm text-gray-500">${doctor.consultationFee} • {doctor.experience} years exp</p>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      No available doctors found for this specialization in this department.
                    </div>
                  )}
                </div>
              )}

              {/* Step 4: Date & Time Selection */}
              {bookStep === 'time' && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Select Date & Time</h3>
                    <button
                      onClick={() => setBookStep('doctor')}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      Back
                    </button>
                  </div>
                  <p className="text-sm text-gray-500 mb-4">
                    Doctor: <span className="font-medium">
                      {doctors.find(d => d._id === selectedDoctorId)?.firstName ? `Dr. ${doctors.find(d => d._id === selectedDoctorId).firstName} ${doctors.find(d => d._id === selectedDoctorId).lastName}` : 'Loading...'}
                    </span>
                  </p>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Select Date</label>
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    {availableSlots.length > 0 && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Available Time Slots</label>
                        <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto">
                          {availableSlots.map((slot) => (
                            <button
                              key={slot.startTime}
                              onClick={() => handleTimeSelect(`${slot.startTime} - ${slot.endTime}`)}
                              className={`p-3 border-2 rounded-xl text-sm font-medium transition-all ${
                                selectedTime === `${slot.startTime} - ${slot.endTime}`
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : 'bg-white text-gray-700 border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                              }`}
                            >
                              {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedDate && availableSlots.length === 0 && (
                      <p className="text-center text-gray-500 py-4">No available slots for this date. Please select another date.</p>
                    )}

                    {availableSlots.length === 0 && !selectedDate && (
                      <p className="text-center text-gray-500 py-4">Select a date to see available time slots.</p>
                    )}
                  </div>
                </div>
              )}

              {/* Step 5: Appointment Details (after time selection) */}
              {bookStep === 'time' && selectedTime && (
                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Appointment Details</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Reason for Visit *</label>
                      <input
                        type="text"
                        value={appointmentReason}
                        onChange={(e) => setAppointmentReason(e.target.value)}
                        placeholder="e.g., Regular checkup, Follow-up, etc."
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Symptoms (comma separated)</label>
                      <input
                        type="text"
                        value={appointmentSymptoms}
                        onChange={(e) => setAppointmentSymptoms(e.target.value)}
                        placeholder="e.g., headache, fever, fatigue"
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-end space-x-3 pt-6 border-t">
                {bookStep !== 'department' && (
                  <button
                    onClick={() => {
                      if (bookStep === 'specialization') setBookStep('department')
                      else if (bookStep === 'doctor') setBookStep('specialization')
                      else if (bookStep === 'time') setBookStep('doctor')
                    }}
                    className="px-6 py-3 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all duration-200"
                  >
                    Back
                  </button>
                )}
                {(bookStep === 'time' && !selectedTime) ? (
                  <button
                    disabled
                    className="px-8 py-3 bg-gray-300 text-gray-500 rounded-xl font-semibold text-sm cursor-not-allowed"
                  >
                    Select a time slot
                  </button>
                ) : bookStep === 'time' && selectedTime && !appointmentReason ? (
                  <button
                    disabled
                    className="px-8 py-3 bg-gray-300 text-gray-500 rounded-xl font-semibold text-sm cursor-not-allowed"
                  >
                    Fill in reason for visit
                  </button>
                ) : bookStep !== 'time' ? (
                  <button
                    onClick={() => {
                      if (bookStep === 'department') setBookStep('specialization')
                      else if (bookStep === 'specialization') setBookStep('doctor')
                      else if (bookStep === 'doctor') setBookStep('time')
                    }}
                    className="px-8 py-3 bg-blue-600 text-white rounded-xl font-semibold text-sm hover:bg-blue-700 transition-all"
                  >
                    Continue
                  </button>
                ) : (
                  <button
                    onClick={confirmBooking}
                    disabled={bookAppointmentMutation.isLoading}
                    className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold text-sm hover:from-blue-700 hover:to-purple-700 transition-all disabled:opacity-50"
                  >
                    {bookAppointmentMutation.isLoading ? 'Booking...' : 'Confirm Booking'}
                  </button>
                )}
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
                  onClick={() => setShowMedicineModal(false)}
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

              <div className="bg-gradient-to-r from-blue-500 to-purple-500 rounded-3xl p-6 text-white">
                <h3 className="text-xl font-bold mb-4">Prescription Details</h3>
                <div className="space-y-4">
                  {selectedMedicineRecord.treatment?.medications?.length > 0 ? (
                    selectedMedicineRecord.treatment.medications.map((med, index) => (
                      <div key={index} className="bg-white/20 backdrop-blur-sm rounded-xl p-4">
                        <div className="flex justify-between items-start mb-2">
                          <p className="font-bold text-lg">{med.name}</p>
                          <span className="px-3 py-1 bg-white/30 rounded-full text-sm font-semibold">
                            {med.dosage}
                          </span>
                        </div>
                        <div className="flex items-center space-x-6 text-sm">
                          <span className="flex items-center space-x-2">
                            <Clock className="h-4 w-4" />
                            <span>{med.frequency}</span>
                          </span>
                          <span className="flex items-center space-x-2">
                            <Calendar className="h-4 w-4" />
                            <span>{med.duration}</span>
                          </span>
                        </div>
                        {med.instructions && (
                          <div className="text-sm mt-2 bg-white/10 rounded-lg p-2">
                            <span className="font-semibold">Instructions:</span> {med.instructions}
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-blue-100">No medications prescribed.</p>
                  )}
                </div>
              </div>

              <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl p-6 border border-amber-200">
                <h3 className="font-semibold text-amber-900 text-lg mb-4 flex items-center">
                  <AlertTriangle className="h-6 w-6 mr-3" />
                  Important Notes
                </h3>
                <ul className="space-y-2 text-amber-800">
                  <li className="flex items-center"><CheckCircle className="h-4 w-4 mr-2" /> Take medications exactly as prescribed</li>
                  <li className="flex items-center"><CheckCircle className="h-4 w-4 mr-2" /> Complete the full course of antibiotics</li>
                  <li className="flex items-center"><CheckCircle className="h-4 w-4 mr-2" /> Contact your doctor if side effects occur</li>
                  <li className="flex items-center"><CheckCircle className="h-4 w-4 mr-2" /> Keep medications out of reach of children</li>
                </ul>
              </div>
            </div>

            <div className="flex justify-end p-8 border-t border-gray-100 bg-gray-50/50">
              <button
                onClick={() => setShowMedicineModal(false)}
                className="bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white px-8 py-3 rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                Close Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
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

      {/* Cancel Confirmation Dialog */}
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