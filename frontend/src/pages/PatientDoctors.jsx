import React, { useState } from "react";
import { useQuery } from "react-query";
import { useNavigate } from "react-router-dom";
import {
  UserCheck,
  Search,
  Filter,
  Star,
  Clock,
  DollarSign,
  MapPin,
  Phone,
  Mail,
  BookOpen,
  Activity,
  HeartPulse,
  Shield,
  Users,
  Calendar,
  Award,
  GraduationCap,
  ChevronRight,
  Eye,
  Sparkles,
  BadgeCheck,
  Zap,
  TrendingUp,
  Clock4,
  Stethoscope,
  X,
  ChevronDown,
  MoreVertical,
  LayoutList,
  CheckCircle,
  AlertCircle,
  MapPin as MapPinIcon,
} from "lucide-react";
import { doctorsAPI } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import LoadingSpinner from "../components/LoadingSpinner";

const PatientDoctors = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedSpecialization, setSelectedSpecialization] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(true);
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  // Fetch doctors data
  const {
    data: doctorsData,
    isLoading,
    error,
  } = useQuery("doctors", () => doctorsAPI.getAll(), {
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const doctors =
    doctorsData?.data?.data?.doctors ||
    doctorsData?.data?.doctors ||
    doctorsData?.data ||
    [];

  // Get unique departments and specializations for filters
  const departments = [
    ...new Set(
      doctors
        .map((doctor) => doctor.department || doctor.departments?.[0])
        .filter(Boolean)
    ),
  ];

  const specializations = [
    ...new Set(doctors.map((doctor) => doctor.specialization).filter(Boolean)),
  ];

  // Filter doctors based on search term and filters
  const filteredDoctors = doctors.filter((doctor) => {
    const matchesSearch =
      doctor.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctor.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctor.specialization?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctor.department?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctor.departments?.some((d) => d.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDepartment = !selectedDepartment || doctor.department === selectedDepartment || doctor.departments?.includes(selectedDepartment);
    const matchesSpecialization = !selectedSpecialization || doctor.specialization === selectedSpecialization;
    const matchesAvailability = availabilityFilter === "all" || (availabilityFilter === "available" && doctor.isAvailable);

    return matchesSearch && matchesDepartment && matchesSpecialization && matchesAvailability;
  });

  const getInitials = (firstName, lastName) => {
    return `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase();
  };

  const formatExperience = (experience) => {
    if (!experience) return "Experience not specified";
    return `${experience} year${experience > 1 ? "s" : ""} experience`;
  };

  const handleBookAppointment = (doctor) => {
    navigate(`/book-appointment?doctorId=${doctor._id}`, {
      state: { doctorId: doctor._id },
    });
  };

  const handleViewProfile = (doctor) => {
    setSelectedDoctor(doctor);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full mx-4 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="h-8 w-8 text-red-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">
            Unable to Load Doctors
          </h3>
          <p className="text-gray-600 mb-6">
            {error.response?.data?.message ||
              "Please check your connection and try again."}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Find Your Doctor
          </h1>
          <p className="text-gray-600">
            Browse and book appointments with our expert medical professionals
          </p>
        </div>

        <div className="flex gap-8">
          {/* Left Sidebar - Filters */}
          <aside className="w-full lg:w-64 flex-shrink-0">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 sticky top-24 h-fit">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Filters</h3>
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  {showFilters ? "Hide" : "Show"} Filters
                </button>
              </div>

              {showFilters && (
                <div className="space-y-6">
                  {/* Search */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Search
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Search doctors..."
                        className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 text-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Department Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Department
                    </label>
                    <select
                      value={selectedDepartment}
                      onChange={(e) => setSelectedDepartment(e.target.value)}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 text-sm appearance-none"
                    >
                      <option value="">All Departments</option>
                      {departments.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Specialization Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Specialization
                    </label>
                    <select
                      value={selectedSpecialization}
                      onChange={(e) => setSelectedSpecialization(e.target.value)}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 text-sm appearance-none"
                    >
                      <option value="">All Specializations</option>
                      {specializations.map((spec) => (
                        <option key={spec} value={spec}>
                          {spec}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Availability Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Availability
                    </label>
                    <select
                      value={availabilityFilter}
                      onChange={(e) => setAvailabilityFilter(e.target.value)}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 text-sm appearance-none"
                    >
                      <option value="all">All Doctors</option>
                      <option value="available">Available Now</option>
                    </select>
                  </div>

                  {/* Clear Filters */}
                  {(selectedDepartment || selectedSpecialization || availabilityFilter !== "all" || searchTerm) && (
                    <button
                      onClick={() => {
                        setSearchTerm("");
                        setSelectedDepartment("");
                        setSelectedSpecialization("");
                        setAvailabilityFilter("all");
                      }}
                      className="w-full text-sm text-red-600 hover:text-red-700 font-medium flex items-center justify-center"
                    >
                      <X className="h-4 w-4 mr-1" />
                      Clear All Filters
                    </button>
                  )}
                </div>
              )}
            </div>
          </aside>

          {/* Main Content - Doctors List */}
          <main className="flex-1 min-w-0">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Available Doctors</h2>
                <p className="text-gray-600 mt-1">
                  {searchTerm || selectedDepartment || selectedSpecialization || availabilityFilter !== "all"
                    ? `Showing ${filteredDoctors.length} results for your search`
                    : `Found ${doctors.length} doctors`}
                </p>
              </div>
            </div>

            {filteredDoctors.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-12 text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center mx-auto mb-6">
                  <UserCheck className="h-10 w-10 text-gray-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  No Doctors Found
                </h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto text-lg">
                  {searchTerm || selectedDepartment || selectedSpecialization || availabilityFilter !== "all"
                    ? "We couldn't find any doctors matching your criteria. Try adjusting your search or filters."
                    : "There are currently no doctors available in our system."}
                </p>
                {(searchTerm || selectedDepartment || selectedSpecialization || availabilityFilter !== "all") && (
                  <button
                    onClick={() => {
                      setSearchTerm("");
                      setSelectedDepartment("");
                      setSelectedSpecialization("");
                      setAvailabilityFilter("all");
                    }}
                    className="bg-blue-600 text-white px-8 py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors shadow-lg hover:shadow-blue-500/25"
                  >
                    Clear All Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredDoctors.map((doctor) => (
                  <DoctorListItem
                    key={doctor._id}
                    doctor={doctor}
                    getInitials={getInitials}
                    formatExperience={formatExperience}
                    handleBookAppointment={handleBookAppointment}
                    handleViewProfile={handleViewProfile}
                  />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Doctor Details Modal */}
      {selectedDoctor && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden animate-scale-in">
            <div className="flex justify-between items-center p-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-center space-x-4">
                <div className="h-14 w-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                  <span className="text-white font-semibold text-lg">
                    {getInitials(selectedDoctor.firstName, selectedDoctor.lastName)}
                  </span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    Dr. {selectedDoctor.firstName} {selectedDoctor.lastName}
                  </h2>
                  <p className="text-blue-600 font-medium">{selectedDoctor.specialization || "General Practice"}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDoctor(null)}
                className="p-3 text-gray-400 hover:text-gray-600 hover:bg-white rounded-2xl transition-all duration-200 hover:scale-110"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-180px)]">
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Stethoscope className="h-5 w-5 mr-2 text-blue-600" />
                  Doctor Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Department</p>
                    <p className="text-sm font-semibold text-gray-900">{selectedDoctor.department || "General"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Specialization</p>
                    <p className="text-sm font-semibold text-gray-900">{selectedDoctor.specialization || "General Practice"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Experience</p>
                    <p className="text-sm font-semibold text-gray-900">{formatExperience(selectedDoctor.experience)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Consultation Fee</p>
                    <p className="text-sm font-semibold text-gray-900">${selectedDoctor.consultationFee || "Not specified"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Email</p>
                    <p className="text-sm font-semibold text-gray-900">{selectedDoctor.email}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Phone</p>
                    <p className="text-sm font-semibold text-gray-900">{selectedDoctor.phone || "Not specified"}</p>
                  </div>
                  {selectedDoctor.address && (
                    <div className="md:col-span-2">
                      <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Address</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {selectedDoctor.address.street}, {selectedDoctor.address.city}, {selectedDoctor.address.state}
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">Availability</p>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      selectedDoctor.isAvailable
                        ? 'bg-green-100 text-green-800 border border-green-200'
                        : 'bg-red-100 text-red-800 border border-red-200'
                    }`}>
                      {selectedDoctor.isAvailable ? (
                        <>
                          <div className="w-2 h-2 bg-green-500 rounded-full mr-1"></div>
                          Available Now
                        </>
                      ) : (
                        <>
                          <div className="w-2 h-2 bg-red-500 rounded-full mr-1"></div>
                          Not Available
                        </>
                      )}
                    </span>
                  </div>
                  {selectedDoctor.licenseNumber && (
                    <div>
                      <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">License Number</p>
                      <p className="text-sm font-semibold text-gray-900">{selectedDoctor.licenseNumber}</p>
                    </div>
                  )}
                </div>
              </div>

              {selectedDoctor.departments && selectedDoctor.departments.length > 1 && (
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <MapPinIcon className="h-5 w-5 mr-2 text-purple-600" />
                    Departments
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedDoctor.departments.map((dept, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-800 border border-purple-200"
                      >
                        {dept}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => {
                      handleBookAppointment(selectedDoctor);
                      setSelectedDoctor(null);
                    }}
                    className="inline-flex items-center px-4 py-2.5 border border-emerald-300 rounded-lg text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    disabled={!selectedDoctor.isAvailable}
                  >
                    <BookOpen className="h-4 w-4 mr-2" />
                    Book Appointment
                  </button>
                  <button
                    onClick={() => setSelectedDoctor(null)}
                    className="inline-flex items-center px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Doctor List Item Component
const DoctorListItem = ({
  doctor,
  getInitials,
  formatExperience,
  handleBookAppointment,
  handleViewProfile,
}) => {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 group overflow-hidden">
      <div className="p-6">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg flex-shrink-0">
            <span className="text-white font-semibold text-lg">
              {getInitials(doctor.firstName, doctor.lastName)}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-3 mb-2">
              <h3 className="font-semibold text-gray-900 truncate">
                Dr. {doctor.firstName} {doctor.lastName}
              </h3>
              {doctor.isAvailable && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1"></div>
                  Available
                </span>
              )}
            </div>
            <div className="flex items-center space-x-4 text-sm text-gray-600 flex-wrap">
              <div className="flex items-center">
                <MapPinIcon className="h-4 w-4 mr-1.5 text-purple-500" />
                <span className="font-medium text-gray-900">{doctor.department || "General"}</span>
              </div>
              <div className="flex items-center">
                <Stethoscope className="h-4 w-4 mr-1.5 text-blue-500" />
                <span>{doctor.specialization || "General Practice"}</span>
              </div>
            </div>
            <div className="flex items-center space-x-4 text-sm text-gray-500 mt-2 flex-wrap">
              <div className="flex items-center">
                <Award className="h-4 w-4 mr-1.5 text-orange-500" />
                <span>{formatExperience(doctor.experience)}</span>
              </div>
              <div className="flex items-center">
                <DollarSign className="h-4 w-4 mr-1.5 text-green-500" />
                <span className="font-medium">
                  ${doctor.consultationFee || "Not specified"}
                </span>
                <span className="text-gray-400 ml-1">consultation</span>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-3 ml-auto">
            <button
              onClick={() => handleViewProfile(doctor)}
              className="p-2.5 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-200 border border-gray-200 hover:border-blue-200"
              title="View Details"
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              onClick={() => handleBookAppointment(doctor)}
              disabled={!doctor.isAvailable}
              className="p-2.5 text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
              title="Book Appointment"
            >
              <BookOpen className="h-4 w-4" />
              <span className="text-xs font-medium">Book</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientDoctors;