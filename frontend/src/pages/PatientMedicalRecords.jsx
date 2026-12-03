import React, { useState } from 'react'
import { useQuery } from 'react-query'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import {
  FileText,
  Search,
  Calendar,
  UserCheck,
  Activity,
  Pill,
  TestTube,
  Heart,
  Shield,
  Clock,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Plus,
  Download,
  Eye,
  Filter,
  ChevronDown,
  ChevronUp,
  Stethoscope,
  MapPin,
  ArrowRight,
  Sparkles,
  FileDown,
  Share2,
  Printer,
  Zap,
  Thermometer,
  Scale,
  Ruler,
  User,
  X,
  LayoutList,
  History,
  FolderOpen,
  RotateCcw,
  MoreVertical
} from 'lucide-react'
import { medicalRecordsAPI } from '../services/api'
import toast from 'react-hot-toast'
import jsPDF from 'jspdf'

const PatientMedicalRecords = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [filterDate, setFilterDate] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)

  const { data: medicalRecordsData, isLoading, error } = useQuery(
    'patient-medical-records',
    () => medicalRecordsAPI.getByPatient(user?._id),
    {
      enabled: !!user?._id,
      retry: 1
    }
  )

  const medicalRecords = medicalRecordsData?.data?.data?.medicalRecords ||
                         medicalRecordsData?.data?.medicalRecords ||
                         []

const filteredRecords = medicalRecords.filter(record => {
  const search = searchTerm.trim().toLowerCase()

  const searchableFields = [
    record.diagnosis?.mainProblem,
    record.diagnosis?.notes,
    record.doctorId?.firstName,
    record.doctorId?.lastName,
    record.recordType,
    ...(record.diagnosis?.symptoms || [])
  ]

  const matchesSearch = searchableFields.some(value =>
    String(value || '').toLowerCase().includes(search)
  )

  const matchesType =
    filterType === 'all' || record.recordType === filterType

  const matchesDate =
    !filterDate || record.createdAt?.split('T')[0] === filterDate

  return matchesSearch && matchesType && matchesDate
})

  // Sort latest on top
  const sortedRecords = [...filteredRecords].sort((a, b) =>
    new Date(b.createdAt) - new Date(a.createdAt)
  )

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // Handle View Details
  const handleViewDetails = (record) => {
    setSelectedRecord(record)
    setShowDetailsModal(true)
  }

  // Handle Download Record
  const handleDownloadRecord = (record) => {
    try {
     
const doc = new jsPDF()

const pageWidth = doc.internal.pageSize.getWidth()
const pageHeight = doc.internal.pageSize.getHeight()
const margin = 14
const contentWidth = pageWidth - margin * 2

let yPos = 40

// Helper: automatically add a new page when needed
const checkPageSpace = (requiredSpace = 10) => {
  if (yPos + requiredSpace > pageHeight - 20) {
    doc.addPage()
    yPos = 20
  }
}

// Helper: add wrapped text
const addWrappedText = (label, value, indent = 0) => {
  if (value === null || value === undefined || value === '') return

  const text = `${label}${value}`
  const lines = doc.splitTextToSize(text, contentWidth - indent)

  checkPageSpace(lines.length * 5 + 2)

  doc.text(lines, margin + indent, yPos)
  yPos += lines.length * 5 + 2
}

// Helper: section heading
const addSection = (title) => {
  checkPageSpace(14)
  yPos += 3
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text(title, margin, yPos)
  yPos += 7
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
}

// Header
doc.setFillColor(59, 130, 246)
doc.rect(0, 0, pageWidth, 30, 'F')
doc.setTextColor(255, 255, 255)
doc.setFontSize(18)
doc.text('Medical Record', pageWidth / 2, 15, { align: 'center' })
doc.setFontSize(10)
doc.text(
  'MediCare Clinic - Confidential Medical Document',
  pageWidth / 2,
  22,
  { align: 'center' }
)

doc.setTextColor(0, 0, 0)

// Patient Information
addSection('Patient Information')
addWrappedText(
  'Name: ',
  `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Not provided'
)
addWrappedText('Record Date: ', formatDate(record.createdAt))

// Doctor Information
addSection('Doctor Information')
addWrappedText(
  'Doctor: ',
  `Dr. ${record.doctorId?.firstName || ''} ${record.doctorId?.lastName || ''}`.trim()
)
addWrappedText(
  'Specialization: ',
  record.doctorId?.specialization || 'General Practice'
)

// Patient Complaints
if (record.patientComplaints) {
  addSection('Patient Complaints')
  addWrappedText('', record.patientComplaints)
}

// Diagnosis
if (record.diagnosis) {
  addSection('Diagnosis')

  addWrappedText(
    'Main Problem: ',
    record.diagnosis.mainProblem || 'Not provided'
  )

  if (record.diagnosis.symptoms?.length > 0) {
    addWrappedText('Symptoms: ', record.diagnosis.symptoms.join(', '))
  }

  if (record.diagnosis.notes) {
    addWrappedText('Diagnosis Notes: ', record.diagnosis.notes)
  }
}

// Vital Signs
if (record.vitalSigns) {
  const vitals = record.vitalSigns

  const vitalEntries = [
    ['Blood Pressure', vitals.bloodPressure],
    ['Heart Rate', vitals.heartRate],
    ['Temperature', vitals.temperature],
    ['Respiratory Rate', vitals.respiratoryRate],
    ['Oxygen Saturation', vitals.oxygenSaturation]
  ].filter(([, value]) => value !== undefined && value !== null && value !== '')

  if (vitalEntries.length > 0) {
    addSection('Vital Signs')

    vitalEntries.forEach(([label, value]) => {
      addWrappedText(`${label}: `, String(value))
    })
  }
}

// Medications
if (record.treatment?.medications?.length > 0) {
  addSection('Prescribed Medications')

  record.treatment.medications.forEach((med, index) => {
    checkPageSpace(18)

    addWrappedText(`${index + 1}. `, med.name || 'Unnamed medication')
    addWrappedText('Dosage: ', med.dosage)
    addWrappedText('Frequency: ', med.frequency)
    addWrappedText('Duration: ', med.duration)
    addWrappedText('Instructions: ', med.instructions)
    yPos += 2
  })
}

// Follow-up Instructions
if (record.followUpInstructions) {
  addSection('Follow-up Instructions')
  addWrappedText('', record.followUpInstructions)
}

// Doctor's Notes
if (record.doctorNotes) {
  addSection("Doctor's Notes")
  addWrappedText('', record.doctorNotes)
}

// Footer on every page
const totalPages = doc.internal.getNumberOfPages()

for (let page = 1; page <= totalPages; page++) {
  doc.setPage(page)
  doc.setFontSize(8)
  doc.setTextColor(100, 100, 100)

  doc.text(
    `Generated on ${new Date().toLocaleDateString()}`,
    pageWidth / 2,
    pageHeight - 12,
    { align: 'center' }
  )

  doc.text(
    'Confidential Medical Document - Handle with care',
    pageWidth / 2,
    pageHeight - 7,
    { align: 'center' }
  )
}

doc.save(`medical_record_${record._id}.pdf`)

      toast.success('Medical record downloaded successfully!', {
        icon: '📄',
        style: {
          background: '#10B981',
          color: 'white',
        }
      })
    } catch (error) {
      console.error('PDF generation error:', error)
      toast.error('Failed to download medical record', {
        icon: '❌',
      })
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto mb-6"></div>
          <h3 className="text-2xl font-bold text-gray-900 mb-3">Loading Your Medical Records</h3>
          <p className="text-gray-600 text-lg">Please wait while we fetch your health information</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md text-center border border-white/20">
          <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-3">Error Loading Records</h3>
          <p className="text-gray-600 text-lg mb-8">
            {error.response?.data?.message || 'Failed to load medical records.'}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="w-full bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white py-4 px-6 rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-8 border border-white/20">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center space-x-4 mb-6 lg:mb-0">
                <div className="h-16 w-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-2xl">
                  <FileText className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold text-gray-900 bg-gradient-to-br from-blue-600 to-indigo-700 bg-clip-text text-transparent">
                    Medical Records
                  </h1>
                  <p className="text-gray-600 text-lg mt-2">Your complete health history in one secure place</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-6 mb-8 border border-white/20">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex-1 max-w-xl lg:max-w-none">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by condition, doctor, or symptoms..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 text-lg shadow-sm"
                />
              </div>
            </div>

            <div className="flex space-x-3 w-full lg:w-auto">
              {/* Type Filter */}
              <div className="relative">
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="appearance-none pl-10 pr-10 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 text-sm cursor-pointer"
                >
                  <option value="all">All Types</option>
                  <option value="consultation">Consultation</option>
                  <option value="diagnosis">Diagnosis</option>
                  <option value="treatment">Treatment</option>
                  <option value="follow_up">Follow-up</option>
                  <option value="medicine">Medicine</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>

              {/* Date Filter */}
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="pl-10 pr-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 text-sm"
                />
              </div>

              {/* Toggle Filters */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center px-6 py-4 rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 ${
                  showFilters
                    ? 'bg-blue-100 text-blue-700 border-2 border-blue-200'
                    : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-blue-300'
                }`}>
                <Filter className="h-5 w-5 mr-2" />
                Filters
                {showFilters ? <ChevronUp className="h-4 w-4 ml-2" /> : <ChevronDown className="h-4 w-4 ml-2" />}
              </button>
            </div>
          </div>

          {/* Advanced Filters */}
          {showFilters && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="flex flex-wrap gap-3">
                {[
                  { value: 'all', label: 'All Records', color: 'gray' },
                  { value: 'consultation', label: 'Consultations', color: 'blue' },
                  { value: 'diagnosis', label: 'Diagnoses', color: 'red' },
                  { value: 'treatment', label: 'Treatments', color: 'green' },
                  { value: 'follow_up', label: 'Follow-ups', color: 'purple' },
                  { value: 'medicine', label: 'Medicine', color: 'pink' }
                ].map(({ value, label, color }) => (
                  <button
                    key={value}
                    onClick={() => setFilterType(value)}
                    className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 ${
                      filterType === value
                        ? `bg-${color}-600 text-white shadow-lg`
                        : `bg-${color}-100 text-${color}-700 hover:bg-${color}-200`
                    }`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between mb-6">
          <div className="text-lg text-gray-600 font-medium">
            Showing <span className="font-bold text-gray-900">{sortedRecords.length}</span> of{' '}
            <span className="font-bold text-gray-900">{medicalRecords.length}</span> medical records
          </div>
        </div>

        {/* Medical Records List - Latest on Top */}
        {sortedRecords.length > 0 ? (
          <div className="space-y-4">
            {sortedRecords.map((record) => (
              <MedicalRecordListItem
                key={record._id}
                record={record}
                formatDate={formatDate}
                formatDateTime={formatDateTime}
                onViewDetails={() => handleViewDetails(record)}
                onDownloadRecord={() => handleDownloadRecord(record)}
              />
            ))}
          </div>
        ) : (
          <NoRecordsFound searchTerm={searchTerm} filterType={filterType} filterDate={filterDate} navigate={navigate} />
        )}

        {/* Details Modal */}
        {showDetailsModal && selectedRecord && (
          <DetailsModal
            record={selectedRecord}
            formatDate={formatDate}
            formatDateTime={formatDateTime}
            onClose={() => setShowDetailsModal(false)}
          />
        )}
      </div>
    </div>
  )
}

// Medical Record List Item - Shows only doctor and date, click to expand
const MedicalRecordListItem = ({ record, formatDate, formatDateTime, onViewDetails, onDownloadRecord }) => {
  const [isExpanded, setIsExpanded] = useState(false)

  const getRecordTypeConfig = (type) => {
    const configs = {
      consultation: {
        color: 'bg-blue-100 text-blue-800 border-blue-200',
        gradient: 'from-blue-500 to-blue-600',
        icon: <UserCheck className="h-4 w-4" />
      },
      diagnosis: {
        color: 'bg-red-100 text-red-800 border-red-200',
        gradient: 'from-red-500 to-red-600',
        icon: <Activity className="h-4 w-4" />
      },
      treatment: {
        color: 'bg-green-100 text-green-800 border-green-200',
        gradient: 'from-green-500 to-green-600',
        icon: <Pill className="h-4 w-4" />
      },
      follow_up: {
        color: 'bg-purple-100 text-purple-800 border-purple-200',
        gradient: 'from-purple-500 to-purple-600',
        icon: <Calendar className="h-4 w-4" />
      },
      medicine: {
        color: 'bg-pink-100 text-pink-800 border-pink-200',
        gradient: 'from-pink-500 to-pink-600',
        icon: <Activity className="h-4 w-4" />
      }
    }
    return configs[type] || configs.consultation
  }

  const typeConfig = getRecordTypeConfig(record.recordType)

  return (
    <div
      className={`bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 transition-all duration-500 hover:shadow-xl hover:scale-[1.02] cursor-pointer ${
        isExpanded ? 'ring-2 ring-blue-200' : ''
      }`}
      onClick={() => setIsExpanded(!isExpanded)}
    >
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4 flex-1">
            <div className={`h-12 w-12 bg-gradient-to-br ${typeConfig.gradient} rounded-xl flex items-center justify-center shadow-lg flex-shrink-0`}>
              <Stethoscope className="h-5 w-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {record.diagnosis?.mainProblem || 'Medical Consultation'}
              </h3>
              <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-6">
                <p className="text-gray-600 flex items-center">
                  <UserCheck className="h-4 w-4 mr-2 flex-shrink-0" />
                  <span className="font-medium">Dr. {record.doctorId
  ? `${record.doctorId.firstName || ''} ${record.doctorId.lastName || ''}`.trim()
  : 'Unknown Doctor'}</span>
                </p>
                <p className="text-gray-500 flex items-center">
                  <Calendar className="h-4 w-4 mr-2 flex-shrink-0" />
                  {formatDate(record.createdAt)}
                </p>
                <p className="text-gray-500 flex items-center">
                  <Clock className="h-4 w-4 mr-2 flex-shrink-0" />
                  {formatDateTime(record.createdAt).split(', ')[1] || ''}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold border ${typeConfig.color}`}>
              {typeConfig.icon}
              <span className="ml-2 capitalize">{record.recordType?.replace('_', ' ')}</span>
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation()
                setIsExpanded(!isExpanded)
              }}
              className="h-9 w-9 rounded-xl border-2 border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:border-gray-300 transition-all duration-200"
            >
              {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Expanded Content - Auto show full details */}
        {isExpanded && (
          <div className="px-6 pb-6 border-t border-gray-100 animate-slide-down">
            <div className="space-y-6 pt-4">
              {/* Diagnosis */}
              {record.diagnosis && (
                <div className="bg-blue-50 rounded-xl p-5 border border-blue-100">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                    <Stethoscope className="h-5 w-5 mr-2 text-blue-600" />
                    Diagnosis
                  </h4>
                  <div className="space-y-3 text-sm">
                    {record.diagnosis?.mainProblem && (
                      <div>
                        <span className="font-semibold text-gray-700">Main Problem:</span>
                        <p className="text-gray-600 mt-1">{record.diagnosis.mainProblem}</p>
                      </div>
                    )}
                    {record.diagnosis?.symptoms?.length && (
                      <div>
                        <span className="font-semibold text-gray-700">Symptoms:</span>
                        <p className="text-gray-600 mt-1">{record.diagnosis.symptoms.join(', ')}</p>
                      </div>
                    )}
                    {record.diagnosis?.notes && (
                      <div>
                        <span className="font-semibold text-gray-700">Notes:</span>
                        <p className="text-gray-600 mt-1">{record.diagnosis.notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Medications */}
              {record.treatment?.medications?.length > 0 && (
                <div className="bg-green-50 rounded-xl p-5 border border-green-100">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                    <Pill className="h-5 w-5 mr-2 text-green-600" />
                    Medications
                  </h4>
                  <div className="space-y-3">
                    {record.treatment.medications.map((med, idx) => (
                      <div key={idx} className="bg-white p-4 rounded-lg border border-green-200">
                        <div className="font-medium text-gray-900">{med.name}</div>
                        <div className="text-sm text-gray-600 mt-1">
                          {med.dosage} • {med.frequency} • {med.duration}
                          {med.instructions && ` • ${med.instructions}`}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Vital Signs */}
              {record.vitalSigns && (
                <div className="bg-orange-50 rounded-xl p-5 border border-orange-100">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                    <Activity className="h-5 w-5 mr-2 text-orange-600" />
                    Vital Signs
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
                    {record.vitalSigns.bloodPressure && (
                      <div className="flex items-center space-x-2">
                        <Activity className="h-4 w-4 text-orange-500" />
                        <span>BP: {record.vitalSigns.bloodPressure}</span>
                      </div>
                    )}
                    {record.vitalSigns.heartRate && (
                      <div className="flex items-center space-x-2">
                        <Heart className="h-4 w-4 text-red-500" />
                        <span>HR: {record.vitalSigns.heartRate} bpm</span>
                      </div>
                    )}
                    {record.vitalSigns.temperature && (
                      <div className="flex items-center space-x-2">
                        <Thermometer className="h-4 w-4 text-orange-500" />
                        <span>Temp: {record.vitalSigns.temperature}°F</span>
                      </div>
                    )}
                    {record.vitalSigns.weight && (
                      <div className="flex items-center space-x-2">
                        <Scale className="h-4 w-4 text-green-500" />
                        <span>Weight: {record.vitalSigns.weight} kg</span>
                      </div>
                    )}
                    {record.vitalSigns.height && (
                      <div className="flex items-center space-x-2">
                        <Ruler className="h-4 w-4 text-purple-500" />
                        <span>Height: {record.vitalSigns.height} cm</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Follow-up */}
              {record.followUp && (record.followUp.nextAppointment || record.followUp.instructions || record.followUp.warningSigns?.length) && (
                <div className="bg-purple-50 rounded-xl p-5 border border-purple-100">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                    <Calendar className="h-5 w-5 mr-2 text-purple-600" />
                    Follow-up
                  </h4>
                  <div className="space-y-3 text-sm">
                    {record.followUp.nextAppointment && (
                      <div>
                        <span className="font-semibold text-gray-700">Next Appointment:</span>
                        <p className="text-gray-600 mt-1">{formatDate(record.followUp.nextAppointment)}</p>
                      </div>
                    )}
                    {record.followUp.instructions && (
                      <div>
                        <span className="font-semibold text-gray-700">Instructions:</span>
                        <p className="text-gray-600 mt-1">{record.followUp.instructions}</p>
                      </div>
                    )}
                    {record.followUp.warningSigns?.length && (
                      <div>
                        <span className="font-semibold text-gray-700">Warning Signs:</span>
                        <p className="text-gray-600 mt-1">{record.followUp.warningSigns.join(', ')}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Doctor Notes */}
              {record.doctorNotes && (
                <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                    <FileText className="h-5 w-5 mr-2 text-gray-600" />
                    Doctor's Notes
                  </h4>
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                      {record.doctorNotes}
                    </p>
                  </div>
                </div>
              )}

              {/* Patient Complaints */}
              {record.patientComplaints && (
                <div className="bg-amber-50 rounded-xl p-5 border border-amber-100">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                    <Activity className="h-5 w-5 mr-2 text-amber-600" />
                    Patient Complaints
                  </h4>
                  <p className="text-gray-600">{record.patientComplaints}</p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-end space-x-4 pt-4 border-t border-gray-200">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onDownloadRecord()
                  }}
                  className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-200 transform hover:scale-105 flex items-center space-x-3"
                >
                  <Download className="h-5 w-5" />
                  <span>Download PDF</span>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onViewDetails()
                  }}
                  className="px-6 py-3 bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl font-semibold hover:from-blue-600 hover:to-blue-700 transition-all duration-200 transform hover:scale-105 flex items-center space-x-3 shadow-lg"
                >
                  <Eye className="h-5 w-5" />
                  <span>View Full Details</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// No Records Found Component
const NoRecordsFound = ({ searchTerm, filterType, filterDate, navigate }) => {
  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-12 text-center border border-white/20">
      <div className="max-w-md mx-auto">
        <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-blue-200 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
          <FileText className="h-12 w-12 text-blue-600" />
        </div>
        <h3 className="text-3xl font-bold text-gray-900 mb-4">
          {searchTerm || filterType !== 'all' || filterDate ? 'No Records Found' : 'No Medical Records Yet'}
        </h3>
        <p className="text-gray-600 text-lg mb-8 leading-relaxed">
          {searchTerm || filterType !== 'all' || filterDate
            ? 'Try adjusting your search or filter criteria to find what you\'re looking for.'
            : 'Your medical records will appear here after your appointments. Start your health journey today!'
          }
        </p>
        <button
          onClick={() => navigate('/book-appointment')}
          className="bg-gradient-to-br from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white px-8 py-4 rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg inline-flex items-center space-x-3"
        >
          <Calendar className="h-5 w-5" />
          <span>Book Your First Appointment</span>
        </button>
      </div>
    </div>
  )
}

// Details Modal Component
const DetailsModal = ({ record, formatDate, formatDateTime, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-lg flex items-center justify-center z-50 p-4 transition-all duration-300">
      <div className="bg-white rounded-3xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto transform animate-scale-in border border-white/20">
        <div className="flex justify-between items-center p-8 border-b border-gray-200 sticky top-0 bg-white rounded-t-3xl z-10">
          <div className="flex items-center space-x-4">
            <div className="h-14 w-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
              <FileText className="h-7 w-7 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-gray-900">Medical Record Details</h2>
              <p className="text-gray-600 text-lg mt-2">
                {formatDateTime(record.createdAt)} • Dr. {record.doctorId?.firstName} {record.doctorId?.lastName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-12 w-12 rounded-2xl border-2 border-gray-300 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:border-gray-400 transition-all duration-200 transform hover:scale-110"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-8 space-y-8">
          {/* Diagnosis */}
          {record.diagnosis && (
            <div className="bg-blue-50 rounded-2xl p-6 border-2 border-blue-200">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                <Stethoscope className="h-6 w-6 mr-3 text-blue-600" />
                Diagnosis
              </h3>
              <div className="space-y-4">
                {record.diagnosis?.mainProblem && (
                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-2">Main Problem</p>
                    <p className="text-gray-900 text-lg font-medium">{record.diagnosis.mainProblem}</p>
                  </div>
                )}
                {record.diagnosis?.symptoms?.length && (
                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-3">Symptoms</p>
                    <div className="flex flex-wrap gap-2">
                      {record.diagnosis.symptoms.map((symptom, index) => (
                        <span key={index} className="inline-flex items-center px-4 py-2 bg-red-50 text-red-700 rounded-xl text-sm font-medium border border-red-200">
                          <Zap className="h-3 w-3 mr-2" />
                          {symptom}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {record.diagnosis?.notes && (
                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-2">Clinical Notes</p>
                    <p className="text-gray-600 text-lg leading-relaxed">{record.diagnosis.notes}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Medications */}
          {record.treatment?.medications?.length > 0 && (
            <div className="bg-green-50 rounded-2xl p-6 border-2 border-green-200">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                <Pill className="h-6 w-6 mr-3 text-green-600" />
                Medications
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {record.treatment.medications.map((medication, index) => (
                  <div key={index} className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border-2 border-green-200 hover:border-green-300 transition-all duration-200">
                    <div className="flex items-start justify-between mb-3">
                      <p className="font-bold text-gray-900 text-lg">{medication.name}</p>
                      <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
                        {medication.dosage}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 text-gray-600 mb-3">
                      <span className="flex items-center space-x-2">
                        <Clock className="h-4 w-4" />
                        <span className="text-sm">{medication.frequency}</span>
                      </span>
                      <span className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4" />
                        <span className="text-sm">{medication.duration}</span>
                      </span>
                    </div>
                    {medication.instructions && (
                      <div className="text-gray-600 border-t border-green-200 pt-3">
                        <p className="text-sm font-semibold text-gray-700 mb-1">Instructions</p>
                        <p className="text-sm">{medication.instructions}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Vital Signs */}
          {record.vitalSigns && (
            <div className="bg-orange-50 rounded-2xl p-6 border-2 border-orange-200">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                <Activity className="h-6 w-6 mr-3 text-orange-600" />
                Vital Signs
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {record.vitalSigns.bloodPressure && (
                  <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-red-50 rounded-xl border-2 border-orange-200">
                    <Activity className="h-6 w-6 text-orange-600 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-gray-700">Blood Pressure</p>
                    <p className="font-bold text-gray-900 text-lg">{record.vitalSigns.bloodPressure}</p>
                  </div>
                )}
                {record.vitalSigns.heartRate && (
                  <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-red-50 rounded-xl border-2 border-orange-200">
                    <Heart className="h-6 w-6 text-red-600 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-gray-700">Heart Rate</p>
                    <p className="font-bold text-gray-900 text-lg">{record.vitalSigns.heartRate} bpm</p>
                  </div>
                )}
                {record.vitalSigns.temperature && (
                  <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-red-50 rounded-xl border-2 border-orange-200">
                    <Thermometer className="h-6 w-6 text-orange-600 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-gray-700">Temperature</p>
                    <p className="font-bold text-gray-900 text-lg">{record.vitalSigns.temperature}°F</p>
                  </div>
                )}
                {record.vitalSigns.weight && (
                  <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-red-50 rounded-xl border-2 border-orange-200">
                    <Scale className="h-6 w-6 text-green-600 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-gray-700">Weight</p>
                    <p className="font-bold text-gray-900 text-lg">{record.vitalSigns.weight} kg</p>
                  </div>
                )}
                {record.vitalSigns.height && (
                  <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-red-50 rounded-xl border-2 border-orange-200">
                    <Ruler className="h-6 w-6 text-purple-600 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-gray-700">Height</p>
                    <p className="font-bold text-gray-900 text-lg">{record.vitalSigns.height} cm</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Follow-up */}
          {record.followUp && (record.followUp.nextAppointment || record.followUp.instructions || record.followUp.warningSigns?.length) && (
            <div className="bg-purple-50 rounded-2xl p-6 border-2 border-purple-200">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                <Calendar className="h-6 w-6 mr-3 text-purple-600" />
                Follow-up
              </h3>
              <div className="space-y-3">
                {record.followUp.nextAppointment && (
                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-2">Next Appointment</p>
                    <p className="text-gray-600 text-lg">{formatDate(record.followUp.nextAppointment)}</p>
                  </div>
                )}
                {record.followUp.instructions && (
                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-2">Instructions</p>
                    <p className="text-gray-600 text-lg">{record.followUp.instructions}</p>
                  </div>
                )}
                {record.followUp.warningSigns?.length && (
                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-2">Warning Signs</p>
                    <p className="text-gray-600 text-lg">{record.followUp.warningSigns.join(', ')}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Doctor Notes */}
          {record.doctorNotes && (
            <div className="bg-gray-50 rounded-2xl p-6 border-2 border-gray-200">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                <FileText className="h-6 w-6 mr-3 text-gray-600" />
                Doctor's Notes
              </h3>
              <div className="bg-white rounded-lg p-6 border border-gray-200">
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap text-lg">
                  {record.doctorNotes}
                </p>
              </div>
            </div>
          )}

          {/* Patient Complaints */}
          {record.patientComplaints && (
            <div className="bg-amber-50 rounded-2xl p-6 border-2 border-amber-200">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                <Activity className="h-6 w-6 mr-3 text-amber-600" />
                Patient Complaints
              </h3>
              <p className="text-gray-600 text-lg">{record.patientComplaints}</p>
            </div>
          )}
        </div>

        <div className="flex justify-end p-8 border-t border-gray-200">
          <button
            onClick={onClose}
            className="bg-gradient-to-br from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white px-8 py-4 rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  )
}

export default PatientMedicalRecords