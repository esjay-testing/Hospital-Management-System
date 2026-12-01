import React, { useState } from 'react'
import { useQuery } from 'react-query'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { medicalRecordsAPI } from '../services/api'
import {
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  Pill,
  Stethoscope,
  FileText,
  ChevronDown,
  Zap,
  Heart,
  Activity,
  User,
  Download,
  Share2,
  Eye,
  Search,
  Filter,
  ChevronUp,
  X,
  LayoutList,
  History,
  MapPin,
  MoreVertical
} from 'lucide-react'

const PatientTreatmentRecords = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  const [filterDate, setFilterDate] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)

  const { data, isLoading, error } = useQuery(
    'treatment-records',
    () => medicalRecordsAPI.getByPatient(user?._id),
    { enabled: !!user?._id }
  )

  if (isLoading) return <LoadingState />
  if (error) return <ErrorState />

  const treatments = (data?.data?.medicalRecords || data?.data?.data?.medicalRecords || [])
    .filter(record => record.recordType === 'treatment')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  // Filter records
  const filteredTreatments = treatments.filter(record => {
    const matchesSearch =
      record.diagnosis?.mainProblem?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.doctorId?.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.doctorId?.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.treatment?.medications?.some(m => m.name.toLowerCase().includes(searchTerm.toLowerCase()))

    const matchesDate = !filterDate || record.createdAt?.split('T')[0] === filterDate

    return matchesSearch && matchesDate
  })

  if (filteredTreatments.length === 0) return <EmptyState navigate={navigate} searchTerm={searchTerm} filterDate={filterDate} />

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

  const handleViewDetails = (record) => {
    setSelectedRecord(record)
    setShowDetailsModal(true)
  }

  const handleDownloadRecord = (record) => {
    try {
      const doc = new jsPDF()
      doc.setFillColor(59, 130, 246)
      doc.rect(0, 0, 210, 30, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(18)
      doc.text('Treatment Plan', 105, 15, { align: 'center' })
      doc.setFontSize(10)
      doc.text('MediCare Clinic - Confidential Medical Document', 105, 22, { align: 'center' })
      doc.setTextColor(0, 0, 0)
      let yPos = 40
      doc.setFontSize(12)
      doc.text('Patient Information', 14, yPos)
      yPos += 8
      doc.setFontSize(10)
      doc.text(`Name: ${user?.firstName} ${user?.lastName}`, 14, yPos)
      yPos += 6
      doc.text(`Record Date: ${formatDate(record.createdAt)}`, 14, yPos)
      yPos += 10
      doc.setFontSize(12)
      doc.text('Doctor Information', 14, yPos)
      yPos += 8
      doc.setFontSize(10)
      doc.text(`Doctor: Dr. ${record.doctorId?.firstName} ${record.doctorId?.lastName}`, 14, yPos)
      yPos += 6
      doc.text(`Specialization: ${record.doctorId?.specialization || 'General Practice'}`, 14, yPos)
      yPos += 10
      if (record.treatment?.medications?.length > 0) {
        doc.setFontSize(12)
        doc.text('Medications', 14, yPos)
        yPos += 8
        doc.setFontSize(10)
        record.treatment.medications.forEach((med, index) => {
          doc.text(`${med.name} - ${med.dosage}`, 14, yPos)
          yPos += 5
          doc.text(`${med.frequency} for ${med.duration}`, 20, yPos)
          yPos += 5
          if (med.instructions) {
            doc.text(`Instructions: ${med.instructions}`, 20, yPos)
            yPos += 5
          }
          yPos += 3
        })
        yPos += 2
      }
      if (Array.isArray(record.treatment?.procedures) && record.treatment.procedures.length > 0) {
        doc.setFontSize(12)
        doc.text('Procedures', 14, yPos)
        yPos += 8
        doc.setFontSize(10)
        record.treatment.procedures.forEach((proc, index) => {
          doc.text(`• ${proc}`, 20, yPos)
          yPos += 5
        })
        yPos += 5
      }
      doc.setFontSize(8)
      doc.text(`Generated on ${new Date().toLocaleDateString()}`, 105, 280, { align: 'center' })
      doc.text('This is a confidential medical document - Handle with care', 105, 285, { align: 'center' })
      doc.save(`treatment_plan_${record._id}.pdf`)
      toast.success('Treatment plan downloaded successfully!', { icon: '📄', style: { background: '#10B981', color: 'white' } })
    } catch (error) {
      console.error('PDF generation error:', error)
      toast.error('Failed to download treatment plan', { icon: '❌' })
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-8 border border-white/20">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center space-x-4 mb-6 lg:mb-0">
                <div className="h-16 w-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-2xl">
                  <Stethoscope className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold text-gray-900 bg-gradient-to-br from-blue-600 to-indigo-700 bg-clip-text text-transparent">
                    My Treatment Plans
                  </h1>
                  <p className="text-gray-600 text-lg mt-2">Track your medical treatments and monitor your health journey</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters - Search on left, Filter on right */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-6 mb-8 border border-white/20">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex-1 max-w-xl lg:max-w-none">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by condition, medication, or doctor..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 text-lg shadow-sm"
                />
              </div>
            </div>

            <div className="flex space-x-3 w-full lg:w-auto">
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
                <button
                  onClick={() => setFilterDate('')}
                  className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 ${
                    !filterDate
                      ? 'bg-blue-600 text-white shadow-lg'
                      : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                  }`}>
                  All Dates
                </button>
                {/* Add quick date filters */}
                {['Today', 'This Week', 'This Month'].map((label, index) => {
                  let dateValue = ''
                  if (label === 'Today') dateValue = new Date().toISOString().split('T')[0]
                  if (label === 'This Week') dateValue = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
                  if (label === 'This Month') dateValue = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
                  return (
                    <button
                      key={label}
                      onClick={() => setFilterDate(dateValue)}
                      className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 ${
                        filterDate === dateValue
                          ? 'bg-green-600 text-white shadow-lg'
                          : 'bg-green-100 text-green-700 hover:bg-green-200'
                      }`}>
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between mb-6">
          <div className="text-lg text-gray-600 font-medium">
            Showing <span className="font-bold text-gray-900">{filteredTreatments.length}</span> of{' '}
            <span className="font-bold text-gray-900">{treatments.length}</span> treatment plans
          </div>
        </div>

        {/* Treatment Plans List - Latest on Top */}
        <div className="space-y-4">
          {filteredTreatments.map((record, index) => (
            <TreatmentListItem
              key={record._id}
              record={record}
              stepNumber={filteredTreatments.length - index}
              formatDate={formatDate}
              formatDateTime={formatDateTime}
              onViewDetails={() => handleViewDetails(record)}
              onDownloadRecord={() => handleDownloadRecord(record)}
            />
          ))}
        </div>

        {/* Details Modal */}
        {showDetailsModal && selectedRecord && (
          <TreatmentDetailsModal
            record={selectedRecord}
            formatDate={formatDate}
            formatDateTime={formatDateTime}
            onClose={() => setShowDetailsModal(false)}
            onDownloadRecord={() => handleDownloadRecord(selectedRecord)}
          />
        )}
      </div>
    </div>
  )
}

// Treatment List Item - Shows date and doctor, click to expand
const TreatmentListItem = ({ record, stepNumber, formatDate, formatDateTime, onViewDetails, onDownloadRecord }) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const now = new Date()
  const recordDate = new Date(record.createdAt)
  const isPast = recordDate < now
  const isToday = recordDate.toDateString() === now.toDateString()
  const isFuture = recordDate > now

  const getStatusConfig = () => {
    if (isFuture) {
      return { text: 'Upcoming', color: 'bg-purple-100 text-purple-800 border-purple-200', gradient: 'from-purple-500 to-purple-600', icon: <Clock className="h-4 w-4" /> }
    }
    if (isToday) {
      return { text: 'Active', color: 'bg-blue-100 text-blue-800 border-blue-200', gradient: 'from-blue-500 to-blue-600', icon: <Zap className="h-4 w-4" /> }
    }
    return { text: 'Completed', color: 'bg-green-100 text-green-800 border-green-200', gradient: 'from-green-500 to-green-600', icon: <CheckCircle className="h-4 w-4" /> }
  }

  const status = getStatusConfig()

  const getTreatmentSummary = (record) => {
    const parts = []
    if (record.treatment?.medications?.length > 0) parts.push(`${record.treatment.medications.length} medication(s)`)
    if (Array.isArray(record.treatment?.procedures) && record.treatment.procedures.length > 0) parts.push(`${record.treatment.procedures.length} procedure(s)`)
    if (Array.isArray(record.treatment?.recommendations) && record.treatment.recommendations.length > 0) parts.push(`${record.treatment.recommendations.length} recommendation(s)`)
    return parts.join(' • ') || 'Comprehensive treatment plan'
  }

  return (
    <div
      className={`relative bg-white/90 backdrop-blur-sm rounded-3xl shadow-xl border transition-all duration-500 hover:shadow-2xl ${
        isExpanded ? 'ring-2 ring-opacity-20' : 'hover:scale-[1.02]'
      } ${
        isPast ? 'ring-green-500 border-green-100' :
        isToday ? 'ring-blue-500 border-blue-100' :
        'ring-purple-500 border-purple-100'
      }`}
      onClick={() => setIsExpanded(!isExpanded)}
    >
      <div className="flex items-start p-6 cursor-pointer transition-all duration-300 hover:bg-gray-50/50 rounded-3xl">
        {/* Step Indicator */}
        <div className="flex flex-col items-center mr-6 relative">
          <div className="relative group">
            <div className={`w-14 h-14 text-white rounded-2xl flex items-center justify-center font-bold text-lg shadow-2xl bg-gradient-to-br ${status.gradient} transform group-hover:scale-110 transition-all duration-300`}>
              {isPast ? <CheckCircle className="h-6 w-6" /> : stepNumber}
            </div>
            <div className={`absolute -top-1 -right-1 w-4 h-4 ${isFuture ? 'bg-purple-500' : isToday ? 'bg-blue-500' : 'bg-green-500'} border-2 border-white rounded-full shadow-lg`}></div>
            {isFuture && <div className="absolute inset-0 rounded-2xl border-2 border-purple-300 animate-pulse"></div>}
          </div>
          {!isPast && <div className={`w-1 h-12 mt-4 rounded-full bg-gradient-to-b ${isFuture ? 'from-purple-400 to-purple-200' : 'from-blue-400 to-blue-200'}`}></div>}
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start mb-4 gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-wrap">
              <h3 className="text-2xl font-bold text-gray-900 bg-gradient-to-br from-gray-800 to-gray-900 bg-clip-text text-transparent">
                Treatment Plan #{stepNumber}
              </h3>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-4 py-2 rounded-full text-sm font-semibold border-2 ${status.color} flex items-center space-x-2`}>
                  {status.icon}
                  <span>{status.text}</span>
                </span>
                {record.diagnosis?.mainProblem && (
                  <span className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm font-medium border border-orange-200">
                    {record.diagnosis.mainProblem}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <span className="text-sm text-gray-500 bg-gray-100 px-4 py-2 rounded-full font-medium flex items-center space-x-2">
                <Calendar className="h-4 w-4" />
                <span>
                  {formatDate(record.createdAt)}
                  {isToday && ' • Today'}
                </span>
              </span>
            </div>
          </div>

          <p className="text-gray-600 text-lg mb-4 leading-relaxed">
            {getTreatmentSummary(record)}
          </p>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-6 text-sm text-gray-500">
              {record.treatment?.medications?.length > 0 && (
                <span className="flex items-center space-x-2 bg-blue-50 px-3 py-1.5 rounded-lg">
                  <Pill className="h-4 w-4 text-blue-600" />
                  <span>{record.treatment.medications.length} medication(s)</span>
                </span>
              )}
              {Array.isArray(record.treatment?.procedures) && record.treatment.procedures.length > 0 && (
                <span className="flex items-center space-x-2 bg-purple-50 px-3 py-1.5 rounded-lg">
                  <Stethoscope className="h-4 w-4 text-purple-600" />
                  <span>{record.treatment.procedures.length} procedure(s)</span>
                </span>
              )}
              {isPast && (
                <span className="flex items-center space-x-2 bg-green-50 px-3 py-1.5 rounded-lg text-green-700 font-medium">
                  <CheckCircle className="h-4 w-4" />
                  <span>Completed</span>
                </span>
              )}
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={(e) => { e.stopPropagation(); onViewDetails(); }}
                className="p-2 hover:bg-blue-100 rounded-xl transition-all duration-200 transform hover:scale-110"
              >
                <Eye className="h-5 w-5 text-blue-500" />
              </button>
              <div className={`transform transition-all duration-300 ${isExpanded ? 'rotate-180' : ''}`}>
                <ChevronDown className="h-6 w-6 text-gray-400" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Details */}
      {isExpanded && (
        <div className="px-6 pb-6 ml-20 border-t border-gray-100 pt-6 space-y-6 animate-fade-in">
          {/* Status Banner */}
          <div className={`rounded-2xl p-6 border-l-4 bg-gradient-to-r ${
            isPast ? 'from-green-50 to-emerald-50 border-green-400' :
            isToday ? 'from-blue-50 to-cyan-50 border-blue-400' :
            'from-purple-50 to-violet-50 border-purple-400'
          }`}>
            <div className="flex items-center">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mr-4 ${
                isPast ? 'bg-green-100' : isToday ? 'bg-blue-100' : 'bg-purple-100'
              }`}>
                {status.icon}
              </div>
              <div>
                <h4 className={`text-xl font-bold ${
                  isPast ? 'text-green-900' : isToday ? 'text-blue-900' : 'text-purple-900'
                }`}>
                  {isPast ? 'Treatment Completed' : isToday ? 'Active Treatment' : 'Upcoming Treatment'}
                </h4>
                <p className={`mt-1 ${
                  isPast ? 'text-green-700' : isToday ? 'text-blue-700' : 'text-purple-700'
                }`}>
                  {isPast
                    ? `This treatment plan was completed on ${formatDate(record.createdAt)}`
                    : isToday
                    ? 'Follow this treatment plan as prescribed by your doctor'
                    : 'This treatment plan is scheduled for the future'}
                </p>
              </div>
            </div>
          </div>

          {/* Medications */}
          {record.treatment?.medications?.length > 0 && (
            <div>
              <div className="flex items-center mb-6">
                <div className={isPast ? 'w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mr-4 text-green-600' : 'w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mr-4 text-blue-600'}>
                  <Pill className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-2xl font-bold text-gray-900">Medications</h4>
                  {isPast && <span className="text-sm text-green-600 font-medium bg-green-50 px-3 py-1 rounded-full">Completed</span>}
                </div>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {record.treatment.medications.map((med, i) => (
                  <div key={i} className={`rounded-2xl p-6 border-2 transition-all duration-300 hover:shadow-lg ${
                    isPast
                      ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-200 hover:border-green-300'
                      : 'bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-200 hover:border-blue-300'
                  }`}>
                    <div className="flex justify-between items-start mb-4">
                      <span className="font-bold text-gray-900 text-xl">{med.name}</span>
                      <span className={`text-sm font-semibold px-3 py-1.5 rounded-full ${
                        isPast
                          ? 'bg-green-100 text-green-800 border border-green-200'
                          : 'bg-blue-100 text-blue-800 border border-blue-200'
                      }`}>
                        {med.dosage}
                      </span>
                    </div>
                    <div className="flex items-center space-x-6 text-gray-600 mb-4">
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
                      <div className="text-gray-600 border-t border-gray-200 pt-4">
                        <strong className="text-gray-900">Instructions:</strong> {med.instructions}
                      </div>
                    )}
                    {isPast && (
                      <div className="flex items-center mt-4 text-green-600 text-sm font-medium">
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Completed course
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Procedures */}
          {Array.isArray(record.treatment?.procedures) && record.treatment.procedures.length > 0 && (
            <div>
              <div className="flex items-center mb-6">
                <div className={isPast ? 'w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mr-4 text-green-600' : 'w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mr-4 text-blue-600'}>
                  <Stethoscope className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-2xl font-bold text-gray-900">Procedures</h4>
                  {isPast && <span className="text-sm text-green-600 font-medium bg-green-50 px-3 py-1 rounded-full">Completed</span>}
                </div>
              </div>
              <div className="space-y-4">
                {record.treatment.procedures.map((item, i) => (
                  <div key={i} className="flex items-start p-4 rounded-xl bg-white border border-gray-200 hover:border-gray-300 transition-all duration-200">
                    {isPast ? (
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-4 mt-1 flex-shrink-0">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      </div>
                    ) : (
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-4 mt-1 flex-shrink-0">
                        <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                      </div>
                    )}
                    <span className={`text-lg ${isPast ? 'text-green-800' : 'text-gray-700'}`}>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {Array.isArray(record.treatment?.recommendations) && record.treatment.recommendations.length > 0 && (
            <div>
              <div className="flex items-center mb-6">
                <div className={isPast ? 'w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mr-4 text-green-600' : 'w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mr-4 text-blue-600'}>
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-2xl font-bold text-gray-900">Recommendations</h4>
                  {isPast && <span className="text-sm text-green-600 font-medium bg-green-50 px-3 py-1 rounded-full">Completed</span>}
                </div>
              </div>
              <div className="space-y-4">
                {record.treatment.recommendations.map((item, i) => (
                  <div key={i} className="flex items-start p-4 rounded-xl bg-white border border-gray-200 hover:border-gray-300 transition-all duration-200">
                    {isPast ? (
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-4 mt-1 flex-shrink-0">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      </div>
                    ) : (
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-4 mt-1 flex-shrink-0">
                        <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                      </div>
                    )}
                    <span className={`text-lg ${isPast ? 'text-green-800' : 'text-gray-700'}`}>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Doctor Notes */}
          {record.doctorNotes && (
            <div className={`rounded-2xl p-6 border-l-4 bg-gradient-to-r ${
              isPast ? 'from-green-50 to-emerald-50 border-green-400' :
              isToday ? 'from-blue-50 to-cyan-50 border-blue-400' :
              'from-purple-50 to-violet-50 border-purple-400'
            }`}>
              <div className="flex items-start">
                <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mr-4 flex-shrink-0">
                  <User className="h-6 w-6 text-gray-600" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-gray-900 mb-3">Doctor's Notes</h4>
                  <p className="text-gray-700 leading-relaxed text-lg">{record.doctorNotes}</p>
                </div>
              </div>
            </div>
          )}

          {/* Completion Status */}
          {isPast && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-6 bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl border border-green-200">
              <div className="flex items-center space-x-3 text-green-700 mb-4 sm:mb-0">
                <CheckCircle className="h-6 w-6" />
                <span className="font-semibold text-lg">Treatment successfully completed</span>
              </div>
              <button className="bg-green-600 text-white px-6 py-2 rounded-xl hover:bg-green-700 transition-all duration-200 transform hover:scale-105 font-medium">
                View Follow-up Details
              </button>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
            <button
              onClick={(e) => { e.stopPropagation(); onDownloadRecord(); }}
              className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-200 transform hover:scale-105 flex items-center space-x-3"
            >
              <Download className="h-5 w-5" />
              <span>Download PDF</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const LoadingState = () => (
  <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center">
    <div className="text-center">
      <div className="w-20 h-20 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-6"></div>
      <h3 className="text-2xl font-bold text-gray-900 mb-3">Loading Your Treatment Journey</h3>
      <p className="text-gray-600 text-lg">Please wait while we fetch your medical information</p>
    </div>
  </div>
)

const ErrorState = () => (
  <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center">
    <div className="text-center max-w-md mx-auto">
      <div className="w-20 h-20 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
        <AlertCircle className="h-10 w-10 text-red-600" />
      </div>
      <h3 className="text-2xl font-bold text-gray-900 mb-3">Unable to Load Records</h3>
      <p className="text-gray-600 text-lg mb-6">There was an error fetching your treatment information</p>
      <button
        onClick={() => window.location.reload()}
        className="bg-gradient-to-br from-blue-500 to-blue-600 text-white px-8 py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-blue-700 transition-all duration-200 transform hover:scale-105 shadow-lg"
      >
        Try Again
      </button>
    </div>
  </div>
)

const EmptyState = ({ navigate, searchTerm, filterDate }) => (
  <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center">
    <div className="text-center max-w-md mx-auto">
      <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-blue-200 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
        <Heart className="h-12 w-12 text-blue-600" />
      </div>
      <h3 className="text-3xl font-bold text-gray-900 mb-4">
        {searchTerm || filterDate ? 'No Treatment Plans Found' : 'No Treatment Plans Yet'}
      </h3>
      <p className="text-gray-600 text-lg mb-8 leading-relaxed">
        {searchTerm || filterDate
          ? 'Try adjusting your search or filter criteria.'
          : 'Your treatment plans will appear here once prescribed by your doctor. Check back after your next medical appointment.'
        }
      </p>
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20">
        <p className="text-gray-700 mb-3 font-medium">📅 Schedule your next appointment</p>
        <button
          onClick={() => navigate('/book-appointment')}
          className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white px-6 py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 transform hover:scale-105"
        >
          Book Appointment
        </button>
      </div>
    </div>
  </div>
)

// Treatment Details Modal
const TreatmentDetailsModal = ({ record, formatDate, formatDateTime, onClose, onDownloadRecord }) => {
  const now = new Date()
  const recordDate = new Date(record.createdAt)
  const isPast = recordDate < now
  const isToday = recordDate.toDateString() === now.toDateString()
  const isFuture = recordDate > now

  const getStatusConfig = () => {
    if (isFuture) return { text: 'Upcoming', color: 'bg-purple-100 text-purple-800 border-purple-200', gradient: 'from-purple-500 to-purple-600', icon: <Clock className="h-4 w-4" /> }
    if (isToday) return { text: 'Active', color: 'bg-blue-100 text-blue-800 border-blue-200', gradient: 'from-blue-500 to-blue-600', icon: <Zap className="h-4 w-4" /> }
    return { text: 'Completed', color: 'bg-green-100 text-green-800 border-green-200', gradient: 'from-green-500 to-green-600', icon: <CheckCircle className="h-4 w-4" /> }
  }

  const status = getStatusConfig()

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-lg flex items-center justify-center z-50 p-4 transition-all duration-300">
      <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto transform animate-scale-in border border-white/20">
        <div className="flex justify-between items-center p-8 border-b border-gray-200 sticky top-0 bg-white rounded-t-3xl z-10">
          <div className="flex items-center space-x-4">
            <div className={`h-14 w-14 bg-gradient-to-br ${status.gradient} rounded-2xl flex items-center justify-center shadow-lg`}>
              <Stethoscope className="h-7 w-7 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-gray-900">Treatment Plan Details</h2>
              <p className="text-gray-600 text-lg mt-2">
                {formatDateTime(record.createdAt)} • Dr. {record.doctorId?.firstName} {record.doctorId?.lastName}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="h-12 w-12 rounded-2xl border-2 border-gray-300 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:border-gray-400 transition-all duration-200 transform hover:scale-110">
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-8 space-y-8">
          {/* Status Banner */}
          <div className={`rounded-2xl p-6 border-l-4 bg-gradient-to-r ${
            isPast ? 'from-green-50 to-emerald-50 border-green-400' :
            isToday ? 'from-blue-50 to-cyan-50 border-blue-400' :
            'from-purple-50 to-violet-50 border-purple-400'
          }`}>
            <div className="flex items-center">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mr-4 ${isPast ? 'bg-green-100' : isToday ? 'bg-blue-100' : 'bg-purple-100'}`}>
                {status.icon}
              </div>
              <div>
                <h4 className={`text-xl font-bold ${isPast ? 'text-green-900' : isToday ? 'text-blue-900' : 'text-purple-900'}`}>
                  {isPast ? 'Treatment Completed' : isToday ? 'Active Treatment' : 'Upcoming Treatment'}
                </h4>
                <p className={`mt-1 ${isPast ? 'text-green-700' : isToday ? 'text-blue-700' : 'text-purple-700'}`}>
                  {isPast ? `Completed on ${formatDate(record.createdAt)}` : isToday ? 'Follow as prescribed' : 'Scheduled for future'}
                </p>
              </div>
            </div>
          </div>

          {/* Diagnosis */}
          {record.diagnosis && (
            <div className="bg-blue-50 rounded-2xl p-6 border-2 border-blue-200">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                <Stethoscope className="h-6 w-6 mr-3 text-blue-600" />
                Diagnosis
              </h3>
              <div className="space-y-4">
                {record.diagnosis?.mainProblem && <div><p className="text-sm font-semibold text-gray-700 mb-2">Main Problem</p><p className="text-gray-900 text-lg font-medium">{record.diagnosis.mainProblem}</p></div>}
                {record.diagnosis?.symptoms?.length && <div><p className="text-sm font-semibold text-gray-700 mb-3">Symptoms</p><div className="flex flex-wrap gap-2">{record.diagnosis.symptoms.map((s, i) => <span key={i} className="inline-flex items-center px-4 py-2 bg-red-50 text-red-700 rounded-xl text-sm font-medium border border-red-200"><Zap className="h-3 w-3 mr-2" />{s}</span>)}</div></div>}
                {record.diagnosis?.notes && <div><p className="text-sm font-semibold text-gray-700 mb-2">Clinical Notes</p><p className="text-gray-600 text-lg leading-relaxed">{record.diagnosis.notes}</p></div>}
              </div>
            </div>
          )}

          {/* Medications */}
          {record.treatment?.medications?.length > 0 && (
            <div className="bg-green-50 rounded-2xl p-6 border-2 border-green-200">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center"><Pill className="h-6 w-6 mr-3 text-green-600" />Medications</h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {record.treatment.medications.map((med, idx) => (
                  <div key={idx} className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border-2 border-green-200 hover:border-green-300 transition-all duration-200">
                    <div className="flex items-start justify-between mb-3"><p className="font-bold text-gray-900 text-lg">{med.name}</p><span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-semibold">{med.dosage}</span></div>
                    <div className="flex items-center space-x-4 text-gray-600 mb-3"><span className="flex items-center space-x-2"><Clock className="h-4 w-4" /><span className="text-sm">{med.frequency}</span></span><span className="flex items-center space-x-2"><Calendar className="h-4 w-4" /><span className="text-sm">{med.duration}</span></span></div>
                    {med.instructions && <div className="text-gray-600 border-t border-green-200 pt-3"><p className="text-sm font-semibold text-gray-700 mb-1">Instructions</p><p className="text-sm">{med.instructions}</p></div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Procedures */}
          {Array.isArray(record.treatment?.procedures) && record.treatment.procedures.length > 0 && (
            <div className="bg-purple-50 rounded-2xl p-6 border-2 border-purple-200">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center"><Stethoscope className="h-6 w-6 mr-3 text-purple-600" />Procedures</h3>
              <div className="space-y-4">
                {record.treatment.procedures.map((item, i) => (
                  <div key={i} className="flex items-start p-4 rounded-xl bg-white border border-gray-200 hover:border-gray-300 transition-all duration-200">
                    {isPast ? <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-4 mt-1 flex-shrink-0"><CheckCircle className="w-4 h-4 text-green-600" /></div> : <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-4 mt-1 flex-shrink-0"><div className="w-2 h-2 bg-blue-600 rounded-full"></div></div>}
                    <span className={`text-lg ${isPast ? 'text-green-800' : 'text-gray-700'}`}>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {Array.isArray(record.treatment?.recommendations) && record.treatment.recommendations.length > 0 && (
            <div className="bg-amber-50 rounded-2xl p-6 border-2 border-amber-200">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center"><FileText className="h-6 w-6 mr-3 text-amber-600" />Recommendations</h3>
              <div className="space-y-4">
                {record.treatment.recommendations.map((item, i) => (
                  <div key={i} className="flex items-start p-4 rounded-xl bg-white border border-gray-200 hover:border-gray-300 transition-all duration-200">
                    {isPast ? <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-4 mt-1 flex-shrink-0"><CheckCircle className="w-4 h-4 text-green-600" /></div> : <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-4 mt-1 flex-shrink-0"><div className="w-2 h-2 bg-blue-600 rounded-full"></div></div>}
                    <span className={`text-lg ${isPast ? 'text-green-800' : 'text-gray-700'}`}>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Doctor Notes */}
          {record.doctorNotes && (
            <div className="bg-gray-50 rounded-2xl p-6 border-2 border-gray-200">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center"><FileText className="h-6 w-6 mr-3 text-gray-600" />Doctor's Notes</h3>
              <div className="bg-white rounded-lg p-6 border border-gray-200"><p className="text-gray-700 leading-relaxed whitespace-pre-wrap text-lg">{record.doctorNotes}</p></div>
            </div>
          )}
        </div>

        <div className="flex justify-end p-8 border-t border-gray-200">
          <button onClick={onClose} className="bg-gradient-to-br from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white px-8 py-4 rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg">Close Details</button>
        </div>
      </div>
    </div>
  )
}

import toast from 'react-hot-toast'
import jsPDF from 'jspdf'

export default PatientTreatmentRecords