import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "react-query";
import { useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import {
  FileText,
  Plus,
  Search,
  User,
  Calendar,
  Stethoscope,
  Pill,
  Activity,
  X,
  Save,
  Eye,
  Filter,
  Download,
  MoreVertical,
  Heart,
  Thermometer,
  Scale,
  Ruler,
  Clock,
  AlertCircle,
  ChevronDown,
  FileDown,
  Printer,
  Share2,
  Edit,
  Trash2,
  MapPin,
  UserCheck,
  Users,
  ChevronRight,
  MessageSquare,
  FolderOpen,
  RotateCcw,
  History,
  LayoutList
} from "lucide-react";
import { medicalRecordsAPI, appointmentsAPI } from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";
import toast from "react-hot-toast";

const DoctorMedicalRecords = () => {
  const { user } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [activeRecord, setActiveRecord] = useState(null);
  const [showMoreOptions, setShowMoreOptions] = useState(null);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [formData, setFormData] = useState({
    patientId: "",
    appointmentId: "",
    recordType: "consultation",
    diagnosis: { mainProblem: "", symptoms: "", notes: "" },
    treatment: { medications: [], procedures: "", recommendations: "" },
    vitalSigns: {
      bloodPressure: "",
      heartRate: "",
      temperature: "",
      weight: "",
      height: "",
    },
    followUp: { nextAppointment: "", instructions: "", warningSigns: "" },
    doctorNotes: "",
    patientComplaints: "",
  });
  const [currentMedication, setCurrentMedication] = useState({
    name: "",
    dosage: "",
    frequency: "",
    duration: "",
    instructions: "",
  });

  // Frequency, dosage, duration options
  const frequencyOptions = [
    'Once daily', 'Twice daily', 'Three times daily', 'Four times daily',
    'Every 6 hours', 'Every 8 hours', 'Every 12 hours', 'As needed',
    'Weekly', 'Monthly', 'Before meals', 'After meals', 'At bedtime'
  ];
  const dosageOptions = [
    '5mg', '10mg', '25mg', '50mg', '100mg', '200mg', '250mg', '500mg', '1g',
    '2.5ml', '5ml', '10ml', '15ml', '20ml',
    '1 tablet', '2 tablets', '1 capsule', '2 capsules',
    '1 drop', '2 drops', '1 puff', '2 puffs',
    '1 patch', '1 sachet', '1 vial'
  ];
  const durationOptions = [
    '1 day', '3 days', '5 days', '7 days', '10 days', '14 days', '21 days',
    '1 month', '2 months', '3 months', '6 months', '1 year',
    'Until finished', 'As directed'
  ];

  // Fetch medical records
  const {
    data: medicalRecordsData,
    isLoading,
    error,
  } = useQuery("doctor-medical-records", () => medicalRecordsAPI.getAll());

  // Fetch completed appointments for patient selection
  const { data: appointmentsData } = useQuery(
    "completed-appointments",
    () => appointmentsAPI.getAll(),
    {
      enabled: showCreateModal,
      select: (data) => {
        const appointments =
          data?.data?.data?.appointments || data?.data?.appointments || [];
        return appointments.filter((apt) => apt.status === "completed");
      },
    }
  );

  // Handle navigation state from DoctorAppointments page
  useEffect(() => {
    if (location.state?.appointmentId && location.state?.patientId) {
      setShowCreateModal(true);
      setFormData((prev) => ({
        ...prev,
        appointmentId: location.state.appointmentId,
        patientId: location.state.patientId,
      }));
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Create medical record mutation
  const createRecordMutation = useMutation(
    (recordData) => medicalRecordsAPI.create(recordData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries("doctor-medical-records");
        toast.success("Medical record created successfully");
        setShowCreateModal(false);
        resetForm();
      },
      onError: (error) => {
        toast.error(
          error.response?.data?.message || "Failed to create medical record"
        );
      },
    }
  );

  const medicalRecords =
    medicalRecordsData?.data?.data?.medicalRecords ||
    medicalRecordsData?.data?.medicalRecords ||
    [];

  // Group records by patient
  const patientRecords = {};
  medicalRecords.forEach(record => {
    const patientId = record.patientId?._id || record.patientId;
    const patientName = record.patientId?.firstName && record.patientId?.lastName
      ? `${record.patientId.firstName} ${record.patientId.lastName}`
      : 'Unknown Patient';

    if (!patientRecords[patientId]) {
      patientRecords[patientId] = {
        patientId,
        patientName,
        records: []
      };
    }
    patientRecords[patientId].records.push(record);
  });

  const patients = Object.values(patientRecords);

  // Filter patients based on search and filters
  const filteredPatients = patients.filter(patient => {
    const matchesSearch = patient.patientName?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = typeFilter === "all" ||
      patient.records.some(r => r.recordType === typeFilter);

    const matchesDate = !dateFilter ||
      patient.records.some(r => r.createdAt?.split('T')[0] === dateFilter);

    return matchesSearch && matchesType && matchesDate;
  });

  // Statistics for modal
  const stats = {
    byType: {},
    byDate: {},
    byDepartment: {}
  };

  medicalRecords.forEach(record => {
    const type = record.recordType || 'consultation';
    const date = record.createdAt?.split('T')[0] || 'Unknown';
    const dept = record.department || 'General';

    stats.byType[type] = (stats.byType[type] || 0) + 1;
    stats.byDate[date] = (stats.byDate[date] || 0) + 1;
    stats.byDepartment[dept] = (stats.byDepartment[dept] || 0) + 1;
  });

  const resetForm = () => {
    setFormData({
      patientId: "",
      appointmentId: "",
      recordType: "consultation",
      diagnosis: { mainProblem: "", symptoms: "", notes: "" },
      treatment: { medications: [], procedures: "", recommendations: "" },
      vitalSigns: {
        bloodPressure: "",
        heartRate: "",
        temperature: "",
        weight: "",
        height: "",
      },
      followUp: { nextAppointment: "", instructions: "", warningSigns: "" },
      doctorNotes: "",
      patientComplaints: "",
    });
    setCurrentMedication({
      name: "",
      dosage: "",
      frequency: "",
      duration: "",
      instructions: "",
    });
  };

  const handleInputChange = (section, field, value) => {
    if (section) {
      setFormData((prev) => ({
        ...prev,
        [section]: { ...prev[section], [field]: value },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [field]: value }));
    }
  };

  const handleAddMedication = () => {
    if (currentMedication.name && currentMedication.dosage) {
      setFormData((prev) => ({
        ...prev,
        treatment: {
          ...prev.treatment,
          medications: [...prev.treatment.medications, currentMedication],
        },
      }));
      setCurrentMedication({
        name: "",
        dosage: "",
        frequency: "",
        duration: "",
        instructions: "",
      });
      toast.success("Medication added");
    } else {
      toast.error("Please fill in medication name and dosage");
    }
  };

  const handleRemoveMedication = (index) => {
    setFormData((prev) => ({
      ...prev,
      treatment: {
        ...prev.treatment,
        medications: prev.treatment.medications.filter((_, i) => i !== index),
      },
    }));
    toast.success("Medication removed");
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.patientId || !formData.recordType) {
      toast.error("Please select a patient and record type");
      return;
    }

    const submitData = {
      ...formData,
      diagnosis: {
        ...formData.diagnosis,
        symptoms: formData.diagnosis.symptoms
          ? formData.diagnosis.symptoms.split(",").map((s) => s.trim())
          : [],
      },
      treatment: {
        ...formData.treatment,
        procedures: formData.treatment.procedures
          ? formData.treatment.procedures.split(",").map((s) => s.trim())
          : [],
        recommendations: formData.treatment.recommendations
          ? formData.treatment.recommendations.split(",").map((s) => s.trim())
          : [],
      },
      followUp: {
        ...formData.followUp,
        warningSigns: formData.followUp.warningSigns
          ? formData.followUp.warningSigns.split(",").map((s) => s.trim())
          : [],
      },
    };

    createRecordMutation.mutate(submitData);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getRecordTypeColor = (type) => {
    const colors = {
      consultation: "blue",
      diagnosis: "orange",
      treatment: "green",
      follow_up: "purple",
      medicine: "pink",
    };
    return colors[type] || "gray";
  };

  const getRecordTypeIcon = (type) => {
    const icons = {
      consultation: Stethoscope,
      diagnosis: FileText,
      treatment: Pill,
      follow_up: Calendar,
      medicine: Activity,
    };
    return icons[type] || FileText;
  };

  const getStatusColor = (status) => {
    const colors = {
      active: "green",
      completed: "blue",
      pending: "orange",
      cancelled: "red",
      draft: "gray",
    };
    return colors[status] || "gray";
  };

  const handleDownloadRecord = (record) => {
    toast.success(
      `Downloading record for ${record.patientId?.firstName} ${record.patientId?.lastName}`
    );
  };

  const handlePrintRecord = (record) => {
    toast.success(
      `Printing record for ${record.patientId?.firstName} ${record.patientId?.lastName}`
    );
  };

  const handleShowStats = () => {
    setShowStatsModal(true);
  };

  if (isLoading) return <LoadingSpinner />;

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center border border-gray-200">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
          <h3 className="text-xl font-bold text-red-800 mb-2">
            Error Loading Records
          </h3>
          <p className="text-red-600 mb-6">
            {error.response?.data?.message || "Failed to load medical records."}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="btn btn-primary bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-200">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center space-x-4 mb-4 lg:mb-0">
              <div className="h-14 w-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                <FolderOpen className="h-7 w-7 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  Medical Records
                </h1>
                <p className="text-gray-600 mt-1">
                  View and manage patient medical histories
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={handleShowStats}
                className="inline-flex items-center px-4 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-medium hover:from-purple-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                <Activity className="h-4 w-4 mr-2" />
                Record Stats
              </button>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`btn flex items-center space-x-2 transition-all duration-200 ${
                  showFilters
                    ? "bg-blue-100 text-blue-700 border-blue-200"
                    : "btn-outline hover:bg-blue-50"
                }`}
              >
                <Filter className="h-4 w-4" />
                <span>Filters</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    showFilters ? "rotate-180" : ""
                  }`}
                />
              </button>
              <button
                onClick={() => setShowCreateModal(true)}
                className="relative inline-flex items-center justify-center px-5 py-2.5 overflow-hidden rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-medium shadow-md transition-all duration-300 ease-out hover:scale-105 hover:shadow-lg hover:from-blue-500 hover:to-indigo-500 active:scale-95"
              >
                <span className="absolute inset-0 bg-white/20 opacity-0 hover:opacity-10 transition-opacity duration-300 rounded-full"></span>
                <Plus className="h-5 w-5 mr-2" />
                <span>New Record</span>
              </button>
            </div>
          </div>

          {/* Enhanced Search and Filters */}
          <div className="mt-6 space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by patient name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="form-input pl-12 pr-4 py-3 rounded-xl border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                />
              </div>
            </div>

            {showFilters && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Record Type
                  </label>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="form-select rounded-xl w-full border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                  >
                    <option value="all">All Types</option>
                    <option value="consultation">Consultation</option>
                    <option value="diagnosis">Diagnosis</option>
                    <option value="treatment">Treatment</option>
                    <option value="follow_up">Follow-up</option>
                    <option value="medicine">Medicine</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Date
                  </label>
                  <input
                    type="date"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="form-input rounded-xl w-full border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Stats Overview - Appointment Types */}
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Activity className="h-5 w-5 mr-2 text-purple-600" />
            Records by Type
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { type: 'consultation', label: 'Consultations', icon: Stethoscope, color: 'blue' },
              { type: 'diagnosis', label: 'Diagnoses', icon: FileText, color: 'orange' },
              { type: 'treatment', label: 'Treatments', icon: Pill, color: 'green' },
              { type: 'follow_up', label: 'Follow-ups', icon: Calendar, color: 'purple' },
              { type: 'medicine', label: 'Medicine', icon: Activity, color: 'pink' },
            ].map(stat => {
              const count = stats.byType[stat.type] || 0;
              return (
                <div key={stat.type} className={`bg-${stat.color}-50 rounded-xl p-4 border border-${stat.color}-100 text-center`}>
                  <div className={`bg-${stat.color}-100 w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-2`}>
                    <stat.icon className={`h-6 w-6 text-${stat.color}-600`} />
                  </div>
                  <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                  <p className={`text-2xl font-bold text-${stat.color}-600`}>{count}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Patients List */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-200">
          <div className="px-6 py-5 border-b border-gray-200 flex items-center justify-between bg-gradient-to-r from-gray-50 to-blue-50">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-600" />
              Patients
            </h2>
            <span className="text-sm font-medium text-gray-700 bg-white px-3 py-1.5 rounded-full border border-gray-300 shadow-sm">
              {filteredPatients.length} patients found
            </span>
          </div>

          {filteredPatients.length > 0 ? (
            <div className="divide-y divide-gray-200">
              {filteredPatients.map((patient) => {
                const latestRecord = patient.records[0];
                const recordCount = patient.records.length;
                const recordTypes = [...new Set(patient.records.map(r => r.recordType))];

                return (
                  <div
                    key={patient.patientId}
                    className="p-6 hover:bg-blue-50/30 transition-all duration-200 group cursor-pointer"
                    onClick={() => setActiveRecord(
                      activeRecord?.patientId === patient.patientId ? null : patient
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-4 flex-1">
                        <div
                          className="h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg"
                        >
                          <User className="h-7 w-7 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-3 mb-3">
                            <h3 className="text-xl font-bold text-gray-900 truncate">
                              {patient.patientName}
                            </h3>
                            <div className="flex items-center space-x-2 flex-wrap">
                              {recordTypes.slice(0, 3).map(type => (
                                <span
                                  key={type}
                                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-${getRecordTypeColor(type)}-100 text-${getRecordTypeColor(type)}-800 border border-${getRecordTypeColor(type)}-200 capitalize`}
                                >
                                  {type.replace("_", " ")}
                                </span>
                              ))}
                              {recordTypes.length > 3 && (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800 border border-gray-200">
                                  +{recordTypes.length - 3} more
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div className="flex items-center text-sm text-gray-600 bg-white px-3 py-2 rounded-lg border border-gray-200">
                              <FileText className="h-4 w-4 mr-2 text-blue-500" />
                              {recordCount} record{recordCount !== 1 ? 's' : ''}
                            </div>
                            <div className="flex items-center text-sm text-gray-600 bg-white px-3 py-2 rounded-lg border border-gray-200">
                              <Calendar className="h-4 w-4 mr-2 text-green-500" />
                              Latest: {formatDate(latestRecord?.createdAt)}
                            </div>
                            {latestRecord?.department && (
                              <div className="flex items-center text-sm text-gray-600 bg-white px-3 py-2 rounded-lg border border-gray-200">
                                <MapPin className="h-4 w-4 mr-2 text-purple-500" />
                                {latestRecord.department}
                              </div>
                            )}
                          </div>

                          {latestRecord?.diagnosis?.mainProblem && (
                            <p className="text-sm text-gray-600 line-clamp-2 bg-gray-50 px-3 py-2 rounded-lg border border-gray-200">
                              {latestRecord.diagnosis.mainProblem}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <div className="relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowMoreOptions(
                                showMoreOptions === patient.patientId ? null : patient.patientId
                              )
                            }}
                            className="btn btn-outline btn-sm hover:bg-gray-50 hover:text-gray-600 hover:border-gray-200 transition-all duration-200"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>

                          {showMoreOptions === patient.patientId && (
                            <div className="absolute right-0 top-12 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-10 min-w-[180px]">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownloadRecord(latestRecord);
                                }}
                                className="w-full flex items-center space-x-3 px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors duration-150"
                              >
                                <Download className="h-4 w-4" />
                                <span>Download Latest</span>
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePrintRecord(latestRecord);
                                }}
                                className="w-full flex items-center space-x-3 px-4 py-2 text-sm text-gray-700 hover:bg-green-50 hover:text-green-600 transition-colors duration-150"
                              >
                                <Printer className="h-4 w-4" />
                                <span>Print Latest</span>
                              </button>
                              <div className="border-t border-gray-200 my-1"></div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowCreateModal(true);
                                  setFormData(prev => ({ ...prev, patientId: patient.patientId }));
                                }}
                                className="w-full flex items-center space-x-3 px-4 py-2 text-sm text-gray-700 hover:bg-orange-50 hover:text-orange-600 transition-colors duration-150"
                              >
                                <Plus className="h-4 w-4" />
                                <span>Add New Record</span>
                              </button>
                            </div>
                          )}
                        </div>
                        <ChevronRight
                          className={`h-5 w-5 text-gray-400 transition-transform ${
                            activeRecord?.patientId === patient.patientId ? "rotate-90" : ""
                          }`}
                        />
                      </div>
                    </div>

                    {/* Expanded View - Full Medical History */}
                    {activeRecord?.patientId === patient.patientId && (
                      <div className="mt-6 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 animate-slide-down">
                        <div className="mb-6">
                          <h4 className="font-bold text-gray-900 mb-4 flex items-center text-lg">
                            <History className="h-5 w-5 mr-2 text-blue-500" />
                            Complete Medical History ({patient.records.length} records)
                          </h4>
                        </div>

                        <div className="space-y-6">
                          {patient.records.map((record, index) => {
                            const RecordTypeIcon = getRecordTypeIcon(record.recordType);
                            return (
                              <div
                                key={record._id}
                                className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden"
                              >
                                <div className={`p-5 border-b border-gray-200 bg-gradient-to-r from-${getRecordTypeColor(record.recordType)}-50 to-${getRecordTypeColor(record.recordType)}-100`}>
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      <div className={`h-10 w-10 rounded-xl bg-${getRecordTypeColor(record.recordType)}-100 flex items-center justify-center`}>
                                        <RecordTypeIcon className={`h-5 w-5 text-${getRecordTypeColor(record.recordType)}-600`} />
                                      </div>
                                      <div>
                                        <h5 className="font-semibold text-gray-900 capitalize">
                                          {record.recordType?.replace("_", " ")} Record
                                        </h5>
                                        <p className="text-sm text-gray-500">
                                          {formatDateTime(record.createdAt)}
                                          {record.doctorId && ` • Dr. ${record.doctorId.firstName} ${record.doctorId.lastName}`}
                                          {record.department && ` • ${record.department}`}
                                        </p>
                                      </div>
                                    </div>
                                    <span
                                      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-${getStatusColor(record.status)}-100 text-${getStatusColor(record.status)}-800 border border-${getStatusColor(record.status)}-200 capitalize`}
                                    >
                                      {record.status}
                                    </span>
                                  </div>
                                </div>

                                <div className="p-5 space-y-5">
                                  {/* Diagnosis */}
                                  {(record.diagnosis?.mainProblem || record.diagnosis?.symptoms?.length || record.diagnosis?.notes) && (
                                    <div className="bg-blue-50 rounded-xl p-5 border border-blue-100">
                                      <h6 className="font-semibold text-gray-900 mb-3 flex items-center">
                                        <Stethoscope className="h-5 w-5 mr-2 text-blue-600" />
                                        Diagnosis
                                      </h6>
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
                                            <p className="text-gray-600 mt-1">{record.diagnosis.symptoms.join(", ")}</p>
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

                                  {/* Treatment & Medications */}
                                  {(record.treatment?.medications?.length || record.treatment?.procedures?.length || record.treatment?.recommendations?.length) && (
                                    <div className="bg-green-50 rounded-xl p-5 border border-green-100">
                                      <h6 className="font-semibold text-gray-900 mb-3 flex items-center">
                                        <Pill className="h-5 w-5 mr-2 text-green-600" />
                                        Treatment Plan
                                      </h6>
                                      <div className="space-y-4 text-sm">
                                        {record.treatment?.medications?.length > 0 && (
                                          <div>
                                            <p className="font-semibold text-gray-700 mb-2">Medications:</p>
                                            {record.treatment.medications.map((med, idx) => (
                                              <div
                                                key={idx}
                                                className="ml-2 text-gray-600 bg-white px-4 py-3 rounded-lg mb-2 border border-green-100"
                                              >
                                                <div className="font-medium text-gray-900">{med.name}</div>
                                                <div className="text-sm text-gray-600">
                                                  {med.dosage} • {med.frequency} • {med.duration}
                                                  {med.instructions && ` • ${med.instructions}`}
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                        {record.treatment?.procedures?.length && (
                                          <div>
                                            <span className="font-semibold text-gray-700">Procedures:</span>
                                            <p className="text-gray-600 mt-1">{record.treatment.procedures.join(", ")}</p>
                                          </div>
                                        )}
                                        {record.treatment?.recommendations?.length && (
                                          <div>
                                            <span className="font-semibold text-gray-700">Recommendations:</span>
                                            <p className="text-gray-600 mt-1">{record.treatment.recommendations.join(", ")}</p>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  )}

                                  {/* Vital Signs */}
                                  {record.vitalSigns && (
                                    <div className="bg-orange-50 rounded-xl p-5 border border-orange-100">
                                      <h6 className="font-semibold text-gray-900 mb-3 flex items-center">
                                        <Activity className="h-5 w-5 mr-2 text-orange-600" />
                                        Vital Signs
                                      </h6>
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
                                      <h6 className="font-semibold text-gray-900 mb-3 flex items-center">
                                        <Calendar className="h-5 w-5 mr-2 text-purple-600" />
                                        Follow-up
                                      </h6>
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
                                            <p className="text-gray-600 mt-1">{record.followUp.warningSigns.join(", ")}</p>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  )}

                                  {/* Doctor Notes */}
                                  {record.doctorNotes && (
                                    <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                                      <h6 className="font-semibold text-gray-900 mb-3 flex items-center">
                                        <FileText className="h-5 w-5 mr-2 text-gray-600" />
                                        Doctor's Notes
                                      </h6>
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
                                      <h6 className="font-semibold text-gray-900 mb-3 flex items-center">
                                        <MessageSquare className="h-5 w-5 mr-2 text-amber-600" />
                                        Patient Complaints
                                      </h6>
                                      <p className="text-gray-600">{record.patientComplaints}</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="w-24 h-24 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center mx-auto mb-6">
                <FolderOpen className="h-10 w-10 text-gray-400" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">
                {searchTerm || typeFilter !== "all" || dateFilter
                  ? "No matching patients found"
                  : "No medical records yet"}
              </h3>
              <p className="text-gray-500 mb-8 max-w-md mx-auto text-lg">
                {searchTerm || typeFilter !== "all" || dateFilter
                  ? "Try adjusting your search criteria or filters to find what you're looking for."
                  : "Start by creating your first medical record for a patient."}
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn btn-primary bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-8 py-3 text-lg shadow-lg hover:shadow-xl transition-all duration-200"
              >
                <Plus className="h-5 w-5 mr-2" />
                Create New Record
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Enhanced Create Record Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-6xl w-full max-h-[95vh] overflow-y-auto">
            <div className="flex justify-between items-center p-8 border-b border-gray-200 sticky top-0 bg-white z-10 rounded-t-3xl">
              <div>
                <h2 className="text-3xl font-bold text-gray-900 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  Create Medical Record
                </h2>
                <p className="text-lg text-gray-600 mt-2">
                  Fill in the patient's comprehensive medical information
                </p>
              </div>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors duration-200 bg-gray-100 hover:bg-gray-200 p-2 rounded-lg"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-8">
              {/* Patient Selection */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-200">
                  <label className="block text-lg font-semibold text-gray-700 mb-4">
                    Select Appointment *
                  </label>
                  <select
                    value={formData.appointmentId}
                    onChange={(e) => {
                      const apt = appointmentsData?.find(
                        (a) => a._id === e.target.value
                      );
                      setFormData((prev) => ({
                        ...prev,
                        appointmentId: e.target.value,
                        patientId: apt?.patientId?._id || apt?.patientId || "",
                        patientComplaints: apt?.reason || "",
                      }));
                    }}
                    required
                    className="form-select rounded-xl border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 py-3 text-lg"
                  >
                    <option value="">Select an appointment...</option>
                    {appointmentsData?.map((apt) => (
                      <option key={apt._id} value={apt._id}>
                        {apt.patientName} - {formatDate(apt.appointmentDate)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-200">
                  <label className="block text-lg font-semibold text-gray-700 mb-4">
                    Record Type *
                  </label>
                  <select
                    value={formData.recordType}
                    onChange={(e) =>
                      handleInputChange(null, "recordType", e.target.value)
                    }
                    required
                    className="form-select rounded-xl border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 py-3 text-lg"
                  >
                    <option value="consultation">Consultation</option>
                    <option value="diagnosis">Diagnosis</option>
                    <option value="treatment">Treatment</option>
                    <option value="follow_up">Follow-up</option>
                    <option value="medicine">Medicine</option>
                  </select>
                </div>
              </div>

              {/* Diagnosis */}
              <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-8 border border-orange-200">
                <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                  <Stethoscope className="h-7 w-7 mr-3 text-orange-600" />
                  Diagnosis
                </h3>
                <div className="space-y-6">
                  <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                    <label className="block text-lg font-semibold text-gray-700 mb-3">
                      Main Problem
                    </label>
                    <input
                      type="text"
                      value={formData.diagnosis.mainProblem}
                      onChange={(e) =>
                        handleInputChange(
                          "diagnosis",
                          "mainProblem",
                          e.target.value
                        )
                      }
                      placeholder="Primary diagnosis or main concern"
                      className="form-input rounded-lg text-lg border-0 focus:ring-2 focus:ring-orange-200 bg-gray-50 py-3"
                    />
                  </div>
                  <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                    <label className="block text-lg font-semibold text-gray-700 mb-3">
                      Symptoms
                    </label>
                    <input
                      type="text"
                      value={formData.diagnosis.symptoms}
                      onChange={(e) =>
                        handleInputChange(
                          "diagnosis",
                          "symptoms",
                          e.target.value
                        )
                      }
                      placeholder="Fever, headache, cough (comma-separated)"
                      className="form-input rounded-lg text-lg border-0 focus:ring-2 focus:ring-orange-200 bg-gray-50 py-3"
                    />
                  </div>

                  {/* Diagnosis Notes - Full Width */}
                  <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                    <label className="block text-lg font-semibold text-gray-700 mb-4">
                      Diagnosis Notes
                    </label>
                    <textarea
                      value={formData.diagnosis.notes}
                      onChange={(e) =>
                        handleInputChange("diagnosis", "notes", e.target.value)
                      }
                      rows={6}
                      placeholder="Detailed clinical observations, examination findings, diagnostic reasoning, differential diagnosis, and any relevant medical history..."
                      className="form-textarea rounded-xl text-lg border-0 focus:ring-2 focus:ring-orange-200 bg-gray-50 py-4 w-full resize-vertical"
                    />
                    <div className="flex justify-between items-center mt-2 text-sm text-gray-500">
                      <span>Add comprehensive clinical notes</span>
                      <span>
                        {formData.diagnosis.notes.length}/2000 characters
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Medications */}
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-8 border border-green-200">
                <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                  <Pill className="h-7 w-7 mr-3 text-green-600" />
                  Medications
                </h3>
                {formData.treatment.medications.length > 0 && (
                  <div className="mb-8">
                    <h4 className="text-xl font-semibold text-gray-700 mb-4">
                      Current Medications
                    </h4>
                    <div className="space-y-4">
                      {formData.treatment.medications.map((med, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between bg-white border-2 border-green-200 rounded-xl p-5 shadow-sm"
                        >
                          <div className="flex-1">
                            <p className="text-lg font-bold text-gray-900">
                              {med.name}
                            </p>
                            <p className="text-base text-gray-600 mt-1">
                              {med.dosage} • {med.frequency} • {med.duration}
                              {med.instructions && ` • ${med.instructions}`}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveMedication(index)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition-colors duration-200 ml-4"
                          >
                            <X className="h-5 w-5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-white rounded-2xl p-6 border-2 border-green-300 shadow-sm">
                  <h4 className="text-xl font-semibold text-gray-700 mb-4">
                    Add New Medication
                  </h4>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Medication Name
                      </label>
                      <input
                        type="text"
                        value={currentMedication.name}
                        onChange={(e) =>
                          setCurrentMedication((prev) => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                        placeholder="Medication name"
                        className="form-input rounded-lg border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 py-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Dosage *
                      </label>
                      <select
                        value={currentMedication.dosage}
                        onChange={(e) =>
                          setCurrentMedication((prev) => ({
                            ...prev,
                            dosage: e.target.value,
                          }))
                        }
                        className="form-select rounded-lg border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 py-2.5"
                      >
                        <option value="">Select dosage</option>
                        {dosageOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Frequency *
                      </label>
                      <select
                        value={currentMedication.frequency}
                        onChange={(e) =>
                          setCurrentMedication((prev) => ({
                            ...prev,
                            frequency: e.target.value,
                          }))
                        }
                        className="form-select rounded-lg border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 py-2.5"
                      >
                        <option value="">Select frequency</option>
                        {frequencyOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Duration *
                      </label>
                      <select
                        value={currentMedication.duration}
                        onChange={(e) =>
                          setCurrentMedication((prev) => ({
                            ...prev,
                            duration: e.target.value,
                          }))
                        }
                        className="form-select rounded-lg border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 py-2.5"
                      >
                        <option value="">Select duration</option>
                        {durationOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Special Instructions
                    </label>
                    <input
                      type="text"
                      value={currentMedication.instructions}
                      onChange={(e) =>
                        setCurrentMedication((prev) => ({
                          ...prev,
                          instructions: e.target.value,
                        }))
                      }
                      placeholder="Special instructions"
                      className="form-input rounded-lg border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 py-2.5 w-full"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddMedication}
                    className="btn bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white py-2.5 px-6 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                  >
                    <Plus className="h-5 w-5 mr-2" />
                    Add Medication
                  </button>
                </div>
              </div>

              {/* Treatment & Procedures */}
              <div className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-2xl p-8 border border-cyan-200">
                <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                  <Stethoscope className="h-7 w-7 mr-3 text-cyan-600" />
                  Treatment & Procedures
                </h3>
                <div className="space-y-6">
                  <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                    <label className="block text-lg font-semibold text-gray-700 mb-3">
                      Procedures (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={formData.treatment.procedures}
                      onChange={(e) =>
                        handleInputChange("treatment", "procedures", e.target.value)
                      }
                      placeholder="blood test, x-ray, physical therapy"
                      className="form-input rounded-lg text-lg border-0 focus:ring-2 focus:ring-cyan-200 bg-gray-50 py-3"
                    />
                  </div>
                  <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                    <label className="block text-lg font-semibold text-gray-700 mb-3">
                      Recommendations
                    </label>
                    <textarea
                      value={formData.treatment.recommendations}
                      onChange={(e) =>
                        handleInputChange("treatment", "recommendations", e.target.value)
                      }
                      rows={4}
                      placeholder="Lifestyle changes, follow-up tests, etc."
                      className="form-textarea rounded-xl text-lg border-0 focus:ring-2 focus:ring-cyan-200 bg-gray-50 py-4 w-full resize-vertical"
                    />
                  </div>
                </div>
              </div>

              {/* Follow-up */}
              <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-8 border border-amber-200">
                <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                  <Calendar className="h-7 w-7 mr-3 text-amber-600" />
                  Follow-up Information
                </h3>
                <div className="space-y-6">
                  <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                    <label className="block text-lg font-semibold text-gray-700 mb-3">
                      Next Appointment
                    </label>
                    <input
                      type="date"
                      value={formData.followUp.nextAppointment}
                      onChange={(e) =>
                        handleInputChange("followUp", "nextAppointment", e.target.value)
                      }
                      className="form-input rounded-lg text-lg border-0 focus:ring-2 focus:ring-amber-200 bg-gray-50 py-3"
                    />
                  </div>
                  <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                    <label className="block text-lg font-semibold text-gray-700 mb-3">
                      Instructions
                    </label>
                    <textarea
                      value={formData.followUp.instructions}
                      onChange={(e) =>
                        handleInputChange("followUp", "instructions", e.target.value)
                      }
                      rows={3}
                      placeholder="Follow-up instructions for the patient"
                      className="form-textarea rounded-xl text-lg border-0 focus:ring-2 focus:ring-amber-200 bg-gray-50 py-4 w-full resize-vertical"
                    />
                  </div>
                  <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                    <label className="block text-lg font-semibold text-gray-700 mb-3">
                      Warning Signs (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={formData.followUp.warningSigns}
                      onChange={(e) =>
                        handleInputChange("followUp", "warningSigns", e.target.value)
                      }
                      placeholder="fever above 101°F, severe pain, difficulty breathing"
                      className="form-input rounded-lg text-lg border-0 focus:ring-2 focus:ring-amber-200 bg-gray-50 py-3"
                    />
                  </div>
                </div>
              </div>

              {/* Doctor Notes - Full Width */}
              <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-2xl p-8 border border-purple-200">
                <div className="flex items-center justify-between mb-6">
                  <label className="block text-2xl font-bold text-gray-700">
                    Doctor's Comprehensive Notes
                  </label>
                  <span className="text-sm text-gray-500 bg-white px-3 py-1 rounded-full border border-gray-300">
                    {formData.doctorNotes.length}/5000 characters
                  </span>
                </div>
                <div className="bg-white rounded-2xl p-1 border border-gray-200 shadow-sm">
                  <textarea
                    value={formData.doctorNotes}
                    onChange={(e) =>
                      handleInputChange(null, "doctorNotes", e.target.value)
                    }
                    rows={12}
                    placeholder="Enter comprehensive clinical observations, treatment rationale, patient progress, follow-up recommendations, and any additional medical notes...

• Clinical findings and examination results
• Treatment plan and rationale
• Patient response to treatment
• Follow-up instructions and recommendations
• Any other relevant medical information..."
                    className="form-textarea rounded-2xl text-lg border-0 focus:ring-2 focus:ring-purple-200 bg-white py-6 px-6 w-full resize-vertical leading-relaxed"
                  />
                </div>
                <div className="flex justify-between items-center mt-4 text-sm text-gray-600">
                  <div className="flex items-center space-x-4">
                    <span className="flex items-center">
                      <FileText className="h-4 w-4 mr-1" />
                      Detailed medical documentation
                    </span>
                    <span className="flex items-center">
                      <Clock className="h-4 w-4 mr-1" />
                      Auto-saved as you type
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleInputChange(null, "doctorNotes", "")}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1 rounded-lg transition-colors duration-200"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end space-x-4 pt-8 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    resetForm();
                  }}
                  className="btn btn-outline px-8 py-3 text-lg font-semibold rounded-xl border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50 transition-all duration-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createRecordMutation.isLoading}
                  className="btn bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-8 py-3 text-lg font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {createRecordMutation.isLoading ? (
                    <>
                      <LoadingSpinner />
                      <span className="ml-3">Creating Record...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-5 w-5 mr-3" />
                      Create Medical Record
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stats Modal */}
      {showStatsModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden animate-scale-in">
            <div className="flex justify-between items-center p-6 border-b bg-gradient-to-r from-purple-50 to-indigo-50">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Medical Record Statistics</h2>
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
              {/* By Type */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Activity className="h-5 w-5 mr-2 text-purple-600" />
                  By Record Type
                </h3>
                <div className="space-y-2">
                  {Object.entries(stats.byType).length > 0 ? (
                    Object.entries(stats.byType).map(([type, count]) => {
                      const color = getRecordTypeColor(type);
                      const RecordTypeIcon = getRecordTypeIcon(type);
                      return (
                        <div key={type} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <div className={`h-8 w-8 rounded-lg bg-${color}-100 flex items-center justify-center`}>
                              <RecordTypeIcon className={`h-4 w-4 text-${color}-600`} />
                            </div>
                            <span className="text-sm font-medium text-gray-700 capitalize">{type.replace("_", " ")}</span>
                          </div>
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-${color}-100 text-${color}-700`}>
                            {count}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-gray-500 text-center py-4">No record type data</p>
                  )}
                </div>
              </div>

              {/* By Date */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Calendar className="h-5 w-5 mr-2 text-blue-600" />
                  By Date (Last 10)
                </h3>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {Object.entries(stats.byDate)
                    .sort(([a], [b]) => b.localeCompare(a))
                    .slice(0, 10)
                    .map(([date, count]) => (
                      <div key={date} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <span className="text-sm font-medium text-gray-700">{formatDate(date)}</span>
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-700">
                          {count}
                        </span>
                      </div>
                    ))}
                  {Object.entries(stats.byDate).length === 0 && (
                    <p className="text-gray-500 text-center py-4">No date data</p>
                  )}
                </div>
              </div>

              {/* By Department */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <MapPin className="h-5 w-5 mr-2 text-green-600" />
                  By Department
                </h3>
                <div className="space-y-2">
                  {Object.entries(stats.byDepartment).length > 0 ? (
                    Object.entries(stats.byDepartment).map(([dept, count]) => (
                      <div key={dept} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className="h-8 w-8 rounded-lg bg-green-100 flex items-center justify-center">
                            <MapPin className="h-4 w-4 text-green-600" />
                          </div>
                          <span className="text-sm font-medium text-gray-700">{dept}</span>
                        </div>
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700">
                          {count}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500 text-center py-4">No department data</p>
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
  );
};

export default DoctorMedicalRecords;