import { memo, useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import WhatsAppChooserModal from '../components/WhatsAppChooserModal';
import SearchableSelect from '../components/SearchableSelect';
import { 
  FaPlus, FaSearch, FaFilter, FaEye, FaEdit, FaTrash, 
  FaBullhorn, FaUserPlus, FaUser, FaTimes, FaCalendarPlus, FaCalendarAlt,
  FaWhatsapp, FaPhoneAlt, FaChevronLeft, FaChevronRight,
  FaUpload, FaDownload, FaFileCsv, FaBuilding, FaChevronDown, FaCheck,
  FaExchangeAlt, FaCheckSquare, FaSquare
} from "react-icons/fa";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import { toast } from "sonner";
import Swal from "sweetalert2";

const LeadManagement = () => {
  const location = useLocation();
  const [waModalLead, setWaModalLead] = useState(null);

  const { themeColors } = useTheme();
  const { token } = useAuth();

  // Data & Pagination State
  const [leads, setLeads] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 10;

  // Bulk Selection & Reassign State
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);
  const [bulkAssigneeId, setBulkAssigneeId] = useState("");
  const [isBulkAssigning, setIsBulkAssigning] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterBranch, setFilterBranch] = useState("");
  const [filterTags, setFilterTags] = useState(location.state?.filterTag ? [location.state.filterTag] : []);
  const [tagDropdownOpen, setTagDropdownOpen] = useState(false);
  const [tagSearch, setTagSearch] = useState("");
  const tagDropdownRef = useRef(null);
  const [filterSalesMember, setFilterSalesMember] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [datePreset, setDatePreset] = useState("");
  const [branches, setBranches] = useState([]);

  const handleDatePreset = (preset) => {
    setDatePreset(preset);
    setCurrentPage(1);
    const now = new Date();
    const format = (d) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    if (preset === 'today') {
      const todayStr = format(now);
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (preset === 'yesterday') {
      const y = new Date();
      y.setDate(y.getDate() - 1);
      const yStr = format(y);
      setStartDate(yStr);
      setEndDate(yStr);
    } else if (preset === 'last7days') {
      const past = new Date();
      past.setDate(now.getDate() - 6);
      setStartDate(format(past));
      setEndDate(format(now));
    } else if (preset === 'thisMonth') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setStartDate(format(firstDay));
      setEndDate(format(lastDay));
    } else if (preset === 'lastMonth') {
      const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
      setStartDate(format(firstDay));
      setEndDate(format(lastDay));
    } else if (preset === 'all') {
      setStartDate("");
      setEndDate("");
      setDatePreset("");
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (tagDropdownRef.current && !tagDropdownRef.current.contains(e.target)) {
        setTagDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Modals & States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [newLead, setNewLead] = useState({ name: "", phone: "", email: "", address: "", source: "", priority: "", assignedTo: "" });
  const [settings, setSettings] = useState({ leadSources: [], priorities: [] });
  const [phoneConflict, setPhoneConflict] = useState(null);

  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [staffList, setStaffList] = useState([]);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState("");
  const [isAssigning, setIsAssigning] = useState(false);
  
  const [isFollowupModalOpen, setIsFollowupModalOpen] = useState(false);
  const [followupLead, setFollowupLead] = useState(null);

  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyLead, setHistoryLead] = useState(null);
  const [newRemarkText, setNewRemarkText] = useState("");
  const [newRemarkStatus, setNewRemarkStatus] = useState("");
  const [newFollowUpDate, setNewFollowUpDate] = useState("");
  const [isSubmittingRemark, setIsSubmittingRemark] = useState(false);

  // Bulk Upload States
  const [isBulkUploadModalOpen, setIsBulkUploadModalOpen] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!token) return;
    
    const fetchBranches = async () => {
      try {
        const baseUrl = import.meta.env.VITE_API_BASE_URL;
        const res = await axios.get(`${baseUrl}/branches`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data.status === "success") {
          setBranches(res.data.data.branches || []);
        }
      } catch (err) {
        console.error("Failed to fetch branches", err);
      }
    };

    const fetchSettings = async () => {
      try {
        const baseUrl = import.meta.env.VITE_API_BASE_URL;
        const res = await axios.get(`${baseUrl}/settings`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data.status === "success") {
          setSettings(res.data.data.settings || { leadSources: [], priorities: [] });
        }
      } catch (err) {
        console.error("Failed to fetch settings", err);
      }
    };

    fetchBranches();
    fetchSettings();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const fetchStaffList = async () => {
      try {
        const baseUrl = import.meta.env.VITE_API_BASE_URL;
        const params = { active: true, limit: 100 };
        if (filterBranch) params.branchId = filterBranch;
        const res = await axios.get(`${baseUrl}/users`, {
          params,
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data.status === "success") {
          setStaffList(res.data.data.users || []);
        }
      } catch (err) {
        console.error("Failed to fetch staff list", err);
      }
    };
    fetchStaffList();
  }, [token, filterBranch]);

  useEffect(() => {
    if (!token) return;
    const delayDebounceFn = setTimeout(() => {
      fetchLeads();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, filterTags, filterSalesMember, filterBranch, startDate, endDate, currentPage, token]);

  useEffect(() => {
    const phone = newLead.phone?.trim();
    if (!phone) {
      setPhoneConflict(null);
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setPhoneConflict(null);
      return;
    }

    const delayDebounce = setTimeout(() => {
      const baseUrl = import.meta.env.VITE_API_BASE_URL;
      axios.get(`${baseUrl}/leads/check-phone`, {
        params: { phone },
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => {
          if (res.data?.exists) {
            const lead = res.data.lead;
            setPhoneConflict({
              exists: true,
              name: lead.name,
              assignedToName: lead.assignedTo?.name || null,
              assignedToRole: lead.assignedTo?.role || null,
            });
          } else {
            setPhoneConflict(null);
          }
        })
        .catch(() => {
          setPhoneConflict(null);
        });
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [newLead.phone, token]);

  const fetchLeads = async () => {
    setIsFetching(true);
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL;
      const params = {
        page: currentPage,
        limit: limit
      };
      
      if (searchTerm) params.search = searchTerm;
      if (filterBranch) params.branchId = filterBranch;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (filterSalesMember) {
        params.assignedTo = filterSalesMember;
      }
      if (filterTags.length > 0) {
        if (filterTags.includes('unassigned')) {
          if (!filterSalesMember) params.assignedTo = 'unassigned';
        }
        const customTags = filterTags.filter(t => t !== 'unassigned');
        if (customTags.length > 0) {
          params.tag = customTags.join(',');
        }
      }

      const response = await axios.get(`${baseUrl}/leads`, {
        params,
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.status === "success") {
        setLeads(response.data.data.leads || []);
        setTotalPages(response.data.pages || 1);
        setTotalItems(response.data.total || 0);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch leads");
    } finally {
      setIsFetching(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage > 0 && newPage <= totalPages) {
      setCurrentPage(newPage);
      setSelectedLeadIds([]);
    }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedLeadIds(leads.map((l) => l._id));
    } else {
      setSelectedLeadIds([]);
    }
  };

  const handleToggleLead = (leadId) => {
    setSelectedLeadIds((prev) =>
      prev.includes(leadId) ? prev.filter((id) => id !== leadId) : [...prev, leadId]
    );
  };

  const handleBulkReassign = async () => {
    if (selectedLeadIds.length === 0) {
      toast.error("Please select at least one lead to reassign");
      return;
    }
    if (!bulkAssigneeId) {
      toast.error("Please select a team member to reassign to");
      return;
    }

    const targetStaff = staffList.find((s) => s._id === bulkAssigneeId);
    const targetName = targetStaff ? `${targetStaff.name} (${targetStaff.role?.toUpperCase()})` : "selected member";

    const result = await Swal.fire({
      title: 'Bulk Reassign Leads?',
      text: `Are you sure you want to reassign ${selectedLeadIds.length} selected lead(s) to ${targetName}?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: themeColors.primary || '#3b82f6',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, Reassign!',
      cancelButtonText: 'Cancel',
    });

    if (!result.isConfirmed) return;

    setIsBulkAssigning(true);
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL;
      const res = await axios.post(
        `${baseUrl}/leads/bulk-reassign`,
        {
          targetUserId: bulkAssigneeId,
          leadIds: selectedLeadIds,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.data.status === "success") {
        toast.success(res.data.message || `Successfully reassigned ${selectedLeadIds.length} leads`);
        setSelectedLeadIds([]);
        setBulkAssigneeId("");
        fetchLeads();
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to bulk reassign leads");
    } finally {
      setIsBulkAssigning(false);
    }
  };

  const handleAddLead = async (e) => {
    e.preventDefault();
    setIsAdding(true);
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL;
      const response = await axios.post(`${baseUrl}/leads`, newLead, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.status === "success") {
        toast.success("Lead created successfully!");
        setIsAddModalOpen(false);
        setNewLead({ name: "", phone: "", email: "", address: "", source: "", priority: "", assignedTo: "" });
        setPhoneConflict(null);
        fetchLeads(); // Refresh leads
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to create lead");
    } finally {
      setIsAdding(false);
    }
  };

  const openAssignModal = (lead) => {
    setSelectedLead(lead);
    setSelectedAssigneeId(lead.assignedTo?._id || "");
    setIsAssignModalOpen(true);
  };

  const handleAssignLead = async () => {
    if (!selectedAssigneeId) {
      toast.error("Please select a team member");
      return;
    }
    setIsAssigning(true);
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL;
      const selectedStaff = staffList.find(s => s._id === selectedAssigneeId);
      const isInstaller = selectedStaff?.role === 'installation' || selectedStaff?.role === 'installer';

      const url = isInstaller 
        ? `${baseUrl}/installation/leads/${selectedLead._id}/assign-rep`
        : `${baseUrl}/leads/${selectedLead._id}/assign`;
        
      const payload = isInstaller 
        ? { installerId: selectedAssigneeId }
        : { userId: selectedAssigneeId };

      const response = await axios.put(url, payload, { 
        headers: { Authorization: `Bearer ${token}` } 
      });

      if (response.data.status === "success") {
        toast.success("Lead assigned successfully!");
        setIsAssignModalOpen(false);
        fetchLeads(); // Refresh list
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to assign lead");
    } finally {
      setIsAssigning(false);
    }
  };

  const handleStatusChange = async (leadId, newStatus) => {
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL;
      const response = await axios.put(`${baseUrl}/leads/${leadId}`, { status: newStatus }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.status === "success") {
        toast.success("Lead status updated successfully");
        setLeads(leads.map(l => l._id === leadId ? { ...l, status: newStatus } : l));
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to update lead status");
    }
  };

  const openFollowupModal = (lead) => {
    setFollowupLead(lead);
    setIsFollowupModalOpen(true);
  };

  const handleDownloadSample = () => {
    const csvContent = "data:text/csv;charset=utf-8,name,email,phone,status,source,priority,assignedTo\nJohn Doe,john@example.com,9876543210,new,Website,high,";
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "sample_leads.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBulkUploadSubmit = async (e) => {
    e.preventDefault();
    if (!bulkFile) return toast.error("Please select a file to upload");
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", bulkFile);
      const baseUrl = import.meta.env.VITE_API_BASE_URL;
      const res = await axios.post(`${baseUrl}/leads/bulk-upload`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      if (res.data.status === "success") {
        toast.success(res.data.message || "Leads uploaded successfully!");
        setIsBulkUploadModalOpen(false);
        setBulkFile(null);
        fetchLeads(); // refresh the list
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to upload leads");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteLead = async (id) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "This lead will be permanently deleted.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      try {
        const baseUrl = import.meta.env.VITE_API_BASE_URL;
        const res = await axios.delete(`${baseUrl}/leads/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data.status === "success") {
          toast.success("Lead deleted successfully");
          fetchLeads();
        }
      } catch (err) {
        console.error(err);
        toast.error(err.response?.data?.message || "Failed to delete lead");
      }
    }
  };

  const closeHistoryModal = () => {
    setIsHistoryModalOpen(false);
    setNewRemarkText("");
    setNewRemarkStatus("");
    setNewFollowUpDate("");
  };

  const handleAddSuperAdminRemark = async (e) => {
    e?.preventDefault();
    if (!historyLead || !newRemarkText.trim()) {
      toast.error("Please enter a remark note.");
      return;
    }

    try {
      setIsSubmittingRemark(true);
      const baseUrl = import.meta.env.VITE_API_BASE_URL;
      const payload = {
        note: newRemarkText.trim(),
      };
      if (newRemarkStatus) {
        payload.status = newRemarkStatus;
      }
      if (newFollowUpDate) {
        payload.followUpDate = new Date(newFollowUpDate).toISOString();
      }

      const res = await axios.post(`${baseUrl}/leads/${historyLead._id}/remarks`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const updatedLead = res.data?.data?.lead || res.data?.lead;
      if (updatedLead) {
        setHistoryLead(updatedLead);
        setLeads(prevLeads => prevLeads.map(l => l._id === updatedLead._id ? { ...l, ...updatedLead } : l));
      } else {
        const newRemarkObj = {
          note: newRemarkText.trim(),
          addedBy: { name: 'Super Admin' },
          createdAt: new Date().toISOString()
        };
        const updated = {
          ...historyLead,
          remarks: [...(historyLead.remarks || []), newRemarkObj],
          status: newRemarkStatus || historyLead.status,
          followUpDate: newFollowUpDate || historyLead.followUpDate
        };
        setHistoryLead(updated);
        setLeads(prevLeads => prevLeads.map(l => l._id === updated._id ? { ...l, ...updated } : l));
      }

      toast.success("Remark added successfully!");
      setNewRemarkText("");
      setNewRemarkStatus("");
      setNewFollowUpDate("");
    } catch (err) {
      console.error("Failed to add remark:", err);
      toast.error(err.response?.data?.message || "Failed to add remark.");
    } finally {
      setIsSubmittingRemark(false);
    }
  };

  const getStatusBadge = (status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('new') || s.includes('pending')) return 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400';
    if (s.includes('contacted') || s.includes('assigned')) return 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400';
    if (s.includes('progress') || s.includes('warm') || s.includes('hot')) return 'bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400';
    if (s.includes('convert') || s.includes('won')) return 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400';
    if (s.includes('lost') || s.includes('missed') || s.includes('cold')) return 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400';
    return 'bg-gray-100 text-gray-700 border-gray-200';
  };

  const getPriorityColor = (priority) => {
    const p = (priority || '').toLowerCase();
    if (p === 'high') return '#ef4444';
    if (p === 'medium') return '#f59e0b';
    if (p === 'low') return '#10b981';
    return themeColors.textSecondary;
  };

  const getVisiblePages = (current, total) => {
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, 4, '...', total];
    if (current >= total - 2) return [1, '...', total - 3, total - 2, total - 1, total];
    return [1, '...', current - 1, current, current + 1, '...', total];
  };

  return (
    <div className="p-6 animate-fade-in max-w-7xl mx-auto">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <FaBullhorn className="text-2xl" style={{ color: themeColors.primary }} />
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: themeColors.text }}>
              Lead Management
            </h1>
          </div>
          <p className="text-sm" style={{ color: themeColors.textSecondary }}>
            Super Admin View: Manage and track all leads across every department
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsBulkUploadModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 border"
            style={{ borderColor: themeColors.primary, color: themeColors.primary, backgroundColor: `${themeColors.primary}10` }}
          >
            <FaUpload className="text-sm" /> Bulk Upload
          </button>
          
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5"
            style={{ backgroundColor: themeColors.primary, color: themeColors.onPrimary }}
          >
            <FaPlus className="text-sm" /> Add New Lead
          </button>
        </div>
      </div>

      {/* Filters and Search */}
      <div 
        className="mb-6 p-4 rounded-xl border flex flex-col gap-3 shadow-sm"
        style={{ backgroundColor: themeColors.surface, borderColor: themeColors.border }}
      >
        <div className="flex w-full gap-3 flex-wrap items-center">
          <div className="relative flex-1 min-w-[200px]">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2" style={{ color: themeColors.textSecondary }} />
            <input 
              type="text" 
              placeholder="Search leads by name, email or phone..." 
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border focus:outline-none focus:ring-1 transition-colors text-sm"
              style={{ backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.text }}
            />
          </div>
          <div className="relative w-full md:w-44">
            <FaBuilding className="absolute left-3 top-1/2 transform -translate-y-1/2 z-10" style={{ color: themeColors.textSecondary }} />
            <select
              value={filterBranch}
              onChange={(e) => {
                setFilterBranch(e.target.value);
                setFilterSalesMember("");
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border focus:outline-none focus:ring-1 transition-colors text-sm appearance-none cursor-pointer"
              style={{ backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.text }}
            >
              <option value="">All Branches</option>
              {branches.map(branch => (
                <option key={branch._id} value={branch._id}>{branch.name}</option>
              ))}
            </select>
          </div>
          <SearchableSelect
            options={[
              { value: "", label: "All Sales Members" },
              { value: "unassigned", label: "Unassigned Leads" },
              ...staffList.map((staff) => ({
                value: staff._id,
                label: `${staff.name} (${staff.role.toUpperCase()})`,
              })),
            ]}
            value={filterSalesMember}
            onChange={(val) => {
              setFilterSalesMember(val);
              setCurrentPage(1);
            }}
            placeholder="Search member name..."
            defaultLabel="All Sales Members"
            icon={FaUser}
            themeColors={themeColors}
            className="w-full md:w-56"
          />
          <div className="relative w-full md:w-44" ref={tagDropdownRef}>
            <button
              type="button"
              onClick={() => setTagDropdownOpen(!tagDropdownOpen)}
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm font-semibold transition-all flex items-center justify-between cursor-pointer"
              style={{
                backgroundColor: filterTags.length > 0 ? `${themeColors.primary}12` : themeColors.background,
                borderColor: filterTags.length > 0 ? themeColors.primary : themeColors.border,
                color: filterTags.length > 0 ? themeColors.primary : themeColors.text,
              }}
            >
              <div className="flex items-center gap-1.5 truncate">
                <FaFilter className="shrink-0" style={{ color: filterTags.length > 0 ? themeColors.primary : themeColors.textSecondary }} />
                <span className="truncate">
                  {filterTags.length === 0
                    ? "All Leads"
                    : filterTags.length === 1
                    ? (filterTags[0] === 'unassigned' ? 'Unassigned' : filterTags[0])
                    : `${filterTags.length} Tags`}
                </span>
              </div>
              <FaChevronDown className={`text-xs transition-transform duration-200 shrink-0 ${tagDropdownOpen ? "rotate-180" : ""}`} style={{ color: themeColors.textSecondary }} />
            </button>

            {tagDropdownOpen && (
              <div
                className="absolute left-0 top-full mt-2 w-64 max-h-80 rounded-2xl border shadow-2xl z-50 flex flex-col overflow-hidden"
                style={{ backgroundColor: themeColors.surface || '#fff', borderColor: themeColors.border }}
              >
                <div className="p-2.5 border-b flex flex-col gap-2" style={{ borderColor: themeColors.border }}>
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: themeColors.textSecondary }}>
                      Filter by Tags ({filterTags.length})
                    </span>
                    {filterTags.length > 0 && (
                      <button
                        type="button"
                        onClick={() => { setFilterTags([]); setCurrentPage(1); }}
                        className="text-[10px] font-bold text-red-500 hover:underline cursor-pointer"
                      >
                        Reset All
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search tags..."
                      value={tagSearch}
                      onChange={e => setTagSearch(e.target.value)}
                      className="w-full pl-7 pr-6 py-1.5 text-xs rounded-lg border outline-none font-medium"
                      style={{ backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.text }}
                    />
                    <FaSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs" style={{ color: themeColors.textSecondary }} />
                    {tagSearch && (
                      <button type="button" onClick={() => setTagSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer">
                        <FaTimes className="text-xs" style={{ color: themeColors.textSecondary }} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-y-auto p-1.5 space-y-0.5 flex-1 max-h-52">
                  <button
                    type="button"
                    onClick={() => { setFilterTags([]); setCurrentPage(1); }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors text-left cursor-pointer hover:opacity-80"
                    style={{
                      backgroundColor: filterTags.length === 0 ? `${themeColors.primary}15` : "transparent",
                      color: filterTags.length === 0 ? themeColors.primary : themeColors.text,
                    }}
                  >
                    <span>All Leads</span>
                    {filterTags.length === 0 && <FaCheck className="text-xs" style={{ color: themeColors.primary }} />}
                  </button>

                  {/* Special unassigned lead tag */}
                  <button
                    type="button"
                    onClick={() => {
                      setFilterTags(prev => {
                        const isSelected = prev.includes('unassigned');
                        return isSelected ? prev.filter(t => t !== 'unassigned') : [...prev, 'unassigned'];
                      });
                      setCurrentPage(1);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors text-left cursor-pointer hover:opacity-80"
                    style={{
                      backgroundColor: filterTags.includes('unassigned') ? `${themeColors.primary}15` : "transparent",
                      color: filterTags.includes('unassigned') ? themeColors.primary : themeColors.text,
                    }}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <div
                        className="w-3.5 h-3.5 rounded border flex items-center justify-center transition-all shrink-0"
                        style={{
                          borderColor: filterTags.includes('unassigned') ? themeColors.primary : themeColors.border,
                          backgroundColor: filterTags.includes('unassigned') ? themeColors.primary : "transparent",
                        }}
                      >
                        {filterTags.includes('unassigned') && <FaCheck className="text-[9px] text-white" />}
                      </div>
                      <span className="truncate font-bold">Unassigned Leads</span>
                    </div>
                  </button>

                  {(settings?.leadTags || [])
                    .filter(t => t.toLowerCase().includes(tagSearch.toLowerCase()))
                    .map(tag => {
                      const isSelected = filterTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            setFilterTags(prev => {
                              const next = isSelected ? prev.filter(item => item !== tag) : [...prev, tag];
                              return next;
                            });
                            setCurrentPage(1);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors text-left cursor-pointer hover:opacity-80"
                          style={{
                            backgroundColor: isSelected ? `${themeColors.primary}15` : "transparent",
                            color: isSelected ? themeColors.primary : themeColors.text,
                          }}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <div
                              className="w-3.5 h-3.5 rounded border flex items-center justify-center transition-all shrink-0"
                              style={{
                                borderColor: isSelected ? themeColors.primary : themeColors.border,
                                backgroundColor: isSelected ? themeColors.primary : "transparent",
                              }}
                            >
                              {isSelected && <FaCheck className="text-[9px] text-white" />}
                            </div>
                            <span className="truncate">{tag}</span>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
          {/* Custom Date Range Filter */}
          <div 
            className="flex items-center gap-1.5 p-1 rounded-lg border transition-all"
            style={{ 
              backgroundColor: themeColors.background, 
              borderColor: (startDate || endDate) ? themeColors.primary : themeColors.border 
            }}
          >
            <div className="flex items-center gap-1.5 pl-2">
              <FaCalendarAlt className="text-xs shrink-0" style={{ color: (startDate || endDate) ? themeColors.primary : themeColors.textSecondary }} />
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setDatePreset("custom");
                  setCurrentPage(1);
                }}
                className="py-1.5 px-1 bg-transparent border-0 focus:outline-none text-xs font-medium cursor-pointer"
                style={{ color: themeColors.text }}
                title="Start Date"
              />
            </div>
            <span className="text-xs font-semibold px-0.5" style={{ color: themeColors.textSecondary }}>to</span>
            <div className="flex items-center gap-1.5 pr-1">
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setDatePreset("custom");
                  setCurrentPage(1);
                }}
                className="py-1.5 px-1 bg-transparent border-0 focus:outline-none text-xs font-medium cursor-pointer"
                style={{ color: themeColors.text }}
                title="End Date"
              />
            </div>
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => handleDatePreset('all')}
                title="Clear date filter"
                className="p-1.5 rounded-md hover:opacity-80 transition cursor-pointer"
                style={{ color: themeColors.danger || '#ef4444' }}
              >
                <FaTimes className="text-xs" />
              </button>
            )}
          </div>
        </div>

        {/* Quick Date Presets Row */}
        <div className="flex items-center gap-2 flex-wrap text-xs pt-2 border-t" style={{ borderColor: `${themeColors.border}40` }}>
          <span className="text-xs font-bold" style={{ color: themeColors.textSecondary }}>Quick Date:</span>
          {[
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'last7days', label: 'Last 7 Days' },
            { id: 'thisMonth', label: 'This Month' },
            { id: 'lastMonth', label: 'Last Month' }
          ].map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleDatePreset(p.id)}
              className="px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer border"
              style={{
                backgroundColor: datePreset === p.id ? `${themeColors.primary}20` : 'transparent',
                borderColor: datePreset === p.id ? themeColors.primary : themeColors.border,
                color: datePreset === p.id ? themeColors.primary : themeColors.textSecondary,
              }}
            >
              {p.label}
            </button>
          ))}
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => handleDatePreset('all')}
              className="px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer border border-red-200"
              style={{
                backgroundColor: '#fee2e2',
                color: '#dc2626',
              }}
            >
              Reset Date
            </button>
          )}
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {selectedLeadIds.length > 0 && (
        <div 
          className="mb-6 p-4 rounded-xl border flex flex-col md:flex-row items-center justify-between gap-4 shadow-md animate-fade-in"
          style={{ 
            backgroundColor: `${themeColors.primary}12`, 
            borderColor: `${themeColors.primary}40` 
          }}
        >
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-sm"
              style={{ backgroundColor: themeColors.primary, color: themeColors.onPrimary }}
            >
              {selectedLeadIds.length}
            </div>
            <div>
              <h4 className="text-sm font-bold" style={{ color: themeColors.text }}>
                {selectedLeadIds.length} Lead{selectedLeadIds.length > 1 ? 's' : ''} Selected
              </h4>
              <p className="text-xs font-medium" style={{ color: themeColors.textSecondary }}>
                Choose a team member to reassign the selected leads
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto flex-wrap sm:flex-nowrap justify-end">
            <div className="w-full sm:w-64">
              <SearchableSelect
                options={[
                  { value: "", label: "Select Team Member" },
                  ...staffList.map((staff) => ({
                    value: staff._id,
                    label: `${staff.name} (${staff.role.toUpperCase()})`,
                  })),
                ]}
                value={bulkAssigneeId}
                onChange={(val) => setBulkAssigneeId(val)}
                placeholder="Search staff to reassign..."
                defaultLabel="Select Team Member"
                icon={FaUser}
                themeColors={themeColors}
              />
            </div>

            <button
              type="button"
              onClick={handleBulkReassign}
              disabled={isBulkAssigning || !bulkAssigneeId}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-md cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: themeColors.primary,
                color: themeColors.onPrimary,
              }}
            >
              <FaExchangeAlt className={isBulkAssigning ? "animate-spin text-xs" : "text-xs"} />
              {isBulkAssigning ? "Reassigning..." : "Reassign Selected"}
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedLeadIds([]);
                setBulkAssigneeId("");
              }}
              className="px-3.5 py-2.5 rounded-lg text-xs font-semibold border transition-colors hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              style={{ borderColor: themeColors.border, color: themeColors.textSecondary }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Leads Table Card */}
      <div 
        className="rounded-xl shadow-sm border overflow-hidden transition-all duration-300 hover:shadow-md flex flex-col min-h-[400px]"
        style={{ backgroundColor: themeColors.surface, borderColor: themeColors.border }}
      >
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse min-w-[1150px]">
            <thead>
              <tr style={{ backgroundColor: `${themeColors.primary}08`, borderBottom: `1px solid ${themeColors.border}` }}>
                <th className="py-4 px-4 font-semibold text-sm whitespace-nowrap w-12 text-center" style={{ color: themeColors.textSecondary }}>
                  <input
                    type="checkbox"
                    checked={leads.length > 0 && selectedLeadIds.length === leads.length}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
                    title="Select all on this page"
                  />
                </th>
                <th className="py-4 px-5 font-semibold text-sm whitespace-nowrap" style={{ color: themeColors.textSecondary }}>Lead Details</th>
                <th className="py-4 px-5 font-semibold text-sm whitespace-nowrap" style={{ color: themeColors.textSecondary }}>Contact & Comm.</th>
                <th className="py-4 px-5 font-semibold text-sm whitespace-nowrap" style={{ color: themeColors.textSecondary }}>Assigned To</th>
                <th className="py-4 px-5 font-semibold text-sm whitespace-nowrap" style={{ color: themeColors.textSecondary }}>Source & Priority</th>
                <th className="py-4 px-5 font-semibold text-sm whitespace-nowrap" style={{ color: themeColors.textSecondary }}>Status</th>
                <th className="py-4 px-5 font-semibold text-sm min-w-[200px]" style={{ color: themeColors.textSecondary }}>Remarks & Follow-Up</th>
                <th className="py-4 px-5 font-semibold text-sm whitespace-nowrap" style={{ color: themeColors.textSecondary }}>Added On</th>
                <th className="py-4 px-5 font-semibold text-sm whitespace-nowrap" style={{ color: themeColors.textSecondary }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isFetching ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 mx-auto" style={{ borderColor: themeColors.primary }}></div>
                  </td>
                </tr>
              ) : leads.length > 0 ? leads.map((lead, index) => {
                const isSelected = selectedLeadIds.includes(lead._id);
                return (
                  <tr 
                    key={lead._id} 
                    style={{ borderBottom: index !== leads.length - 1 ? `1px solid ${themeColors.border}` : 'none' }}
                    className={`hover:bg-black/5 dark:hover:bg-white/5 transition-colors duration-150 group ${isSelected ? 'bg-blue-500/10' : ''}`}
                  >
                    <td className="py-4 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleLead(lead._id)}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
                      />
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span 
                            className="text-sm font-bold cursor-pointer text-blue-600 hover:underline" 
                            onClick={() => { setHistoryLead(lead); setIsHistoryModalOpen(true); }}
                          >
                            {lead.name}
                          </span>
                          {lead.isReassigned && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-orange-500 text-white tracking-wide uppercase">
                              REASSIGNED
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-semibold mt-1 uppercase" style={{ color: getPriorityColor(lead.priority) }}>
                          {lead.priority || 'Normal'} Priority
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex flex-col">
                        <span className="text-xs font-medium" style={{ color: themeColors.textSecondary }}>{lead.email}</span>
                        <span className="text-xs mt-0.5" style={{ color: themeColors.text }}>{lead.phone}</span>
                        {/* Integrations (WhatsApp / Call) */}
                        {lead.integrations && (
                          <div className="flex gap-2 mt-2">
                            {lead.integrations.whatsappLink && (
                              <button onClick={() => setWaModalLead(lead)} 
                                 className="text-[#25D366] hover:scale-110 transition-transform p-1 rounded-full bg-[#25D366]/10"
                                 title="Chat on WhatsApp">
                                <FaWhatsapp />
                              </button>
                            )}
                            {lead.integrations.callUri && (
                              <a href={lead.integrations.callUri} 
                                 className="text-blue-500 hover:scale-110 transition-transform p-1 rounded-full bg-blue-500/10"
                                 title="Make a Call">
                                <FaPhoneAlt />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-5">
                      {lead.assignedTo ? (
                        <div className="flex flex-col">
                          <span className="text-sm font-medium" style={{ color: themeColors.text }}>{lead.assignedTo.name}</span>
                          <span 
                            className="text-[10px] uppercase tracking-wider font-bold mt-1 px-2 py-0.5 rounded-md self-start inline-block border"
                            style={{ backgroundColor: `${themeColors.primary}10`, color: themeColors.primary, borderColor: `${themeColors.primary}30` }}
                          >
                            {lead.assignedTo.role}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs italic" style={{ color: themeColors.textSecondary }}>Unassigned</span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-sm">
                      <span className="font-semibold block" style={{ color: themeColors.text }}>{lead.source || 'Unknown'}</span>
                      {lead.tags && lead.tags.length > 0 && (
                        <div className="flex gap-1 mt-1 flex-wrap">
                          {lead.tags.slice(0, 2).map((tag, i) => (
                            <span key={i} className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-5 text-sm">
                      <select
                        value={lead.status || 'new'}
                        onChange={(e) => handleStatusChange(lead._id, e.target.value)}
                        className={`px-2 py-1.5 rounded-md text-[11px] uppercase font-bold border tracking-wider shadow-sm cursor-pointer outline-none transition-colors min-w-[120px] max-w-[150px] ${getStatusBadge(lead.status)}`}
                      >
                        {['new', 'assigned', 'interested', 'in_process', 'not_interested', 'converted', 'closed'].map(st => (
                          <option key={st} value={st} className="text-gray-900 bg-white dark:bg-gray-800 dark:text-white uppercase font-semibold">
                            {st.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex flex-col gap-2.5 min-w-[220px] max-w-[280px]">
                        {/* Latest Remark Section */}
                        {lead.remarks && lead.remarks.length > 0 ? (
                          <div 
                            onClick={() => { setHistoryLead(lead); setIsHistoryModalOpen(true); }}
                            className="p-2.5 rounded-lg border shadow-sm transition-all hover:shadow-md cursor-pointer group hover:bg-black/5 dark:hover:bg-white/5" 
                            style={{ backgroundColor: themeColors.surface, borderColor: themeColors.border }}
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <div className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: themeColors.primary }}></span>
                                <span className="font-bold text-[10px] uppercase tracking-wider" style={{ color: themeColors.primary }}>Latest Remark</span>
                              </div>
                              <span className="text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: themeColors.primary }}>View History</span>
                            </div>
                            <p className="text-xs leading-relaxed line-clamp-2" style={{ color: themeColors.text }} title={lead.remarks[lead.remarks.length - 1].note}>
                              {lead.remarks[lead.remarks.length - 1].note}
                            </p>
                          </div>
                        ) : (
                          <div className="p-2 rounded-lg border border-dashed flex items-center justify-center" style={{ borderColor: themeColors.border, backgroundColor: 'rgba(0,0,0,0.02)' }}>
                            <span className="text-xs italic" style={{ color: themeColors.textSecondary }}>No remarks yet</span>
                          </div>
                        )}
                        
                        {/* Follow-Up Section */}
                        {lead.followUpDate ? (
                          <div className="flex items-center gap-2 p-2 rounded-lg border" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', borderColor: 'rgba(245, 158, 11, 0.2)' }}>
                            <div className="p-1.5 rounded-md" style={{ backgroundColor: 'rgba(245, 158, 11, 0.2)', color: '#d97706' }}>
                              <FaCalendarPlus className="text-xs" />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: '#b45309' }}>Next Follow-Up</span>
                              <span className="text-xs font-bold" style={{ color: '#92400e' }}>
                                {new Date(lead.followUpDate).toLocaleString('en-IN', { 
                                  day: '2-digit', month: 'short', year: 'numeric', 
                                  hour: '2-digit', minute: '2-digit', hour12: true 
                                })}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-[10px] font-medium italic px-1" style={{ color: themeColors.textSecondary }}>
                            No follow-up scheduled
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-5 text-xs font-medium whitespace-nowrap" style={{ color: themeColors.textSecondary }}>
                      {new Date(lead.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex justify-start items-center gap-2 flex-wrap min-w-[160px]">
                        <button 
                          onClick={() => openAssignModal(lead)}
                          className="p-2 rounded-md transition-all hover:scale-110"
                          style={{ color: '#8b5cf6', backgroundColor: 'rgba(139, 92, 246, 0.1)' }}
                          title="Assign Lead"
                        >
                          <FaUserPlus />
                        </button>
                        
                        <button 
                          onClick={() => handleDeleteLead(lead._id)}
                          className="p-2 rounded-md transition-all hover:scale-110"
                          style={{ color: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)' }}
                          title="Delete Lead"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan="9" className="py-12 text-center">
                    <p className="font-medium" style={{ color: themeColors.textSecondary }}>No leads found matching your criteria.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Controls */}
        {!isFetching && leads.length > 0 && (
          <div className="p-4 border-t flex justify-between items-center" style={{ borderColor: themeColors.border, backgroundColor: `${themeColors.primary}05` }}>
            <span className="text-xs font-medium" style={{ color: themeColors.textSecondary }}>
              Showing Page {currentPage} of {totalPages} ({totalItems} total leads)
            </span>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-2 rounded-md border transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:bg-black/5 dark:hover:bg-white/5"
                style={{ borderColor: themeColors.border, color: themeColors.text }}
              >
                <FaChevronLeft className="text-xs" />
              </button>
              
              <div className="flex gap-1">
                {getVisiblePages(currentPage, totalPages).map((p, i) => {
                  if (p === '...') {
                    return <span key={`ellipsis-${i}`} className="w-8 h-8 flex items-center justify-center text-xs" style={{ color: themeColors.textSecondary }}>...</span>;
                  }
                  return (
                    <button
                      key={p}
                      onClick={() => handlePageChange(p)}
                      className={`w-8 h-8 rounded-md text-xs font-bold transition-all ${currentPage === p ? 'shadow-sm' : 'border'}`}
                      style={{ 
                        backgroundColor: currentPage === p ? themeColors.primary : 'transparent',
                        color: currentPage === p ? themeColors.onPrimary : themeColors.text,
                        borderColor: currentPage === p ? themeColors.primary : themeColors.border
                      }}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>

              <button 
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="p-2 rounded-md border transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:bg-black/5 dark:hover:bg-white/5"
                style={{ borderColor: themeColors.border, color: themeColors.text }}
              >
                <FaChevronRight className="text-xs" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Lead Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div 
            className="w-full max-w-lg rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            style={{ backgroundColor: themeColors.surface, borderColor: themeColors.border, borderWidth: '1px' }}
          >
            <div className="flex justify-between items-center p-5 border-b shrink-0" style={{ borderColor: themeColors.border }}>
              <h2 className="text-xl font-bold" style={{ color: themeColors.text }}>Create New Lead</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="p-2 rounded-full hover:bg-black/5 transition-colors" style={{ color: themeColors.textSecondary }}>
                <FaTimes />
              </button>
            </div>
            
            <form onSubmit={handleAddLead} className="flex flex-col overflow-hidden">
              <div className="p-6 overflow-y-auto custom-scrollbar space-y-4 flex-1">
                <div>
                  <label className="block text-sm font-bold mb-1.5" style={{ color: themeColors.text }}>Full Name *</label>
                  <input 
                    required type="text" placeholder="e.g. Ramesh Lead"
                    value={newLead.name} onChange={(e) => setNewLead({...newLead, name: e.target.value})}
                    className="w-full p-2.5 rounded-lg border focus:ring-2 focus:outline-none transition-colors"
                    style={{ backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.text }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold mb-1.5" style={{ color: themeColors.text }}>Phone *</label>
                    <input 
                      required type="text" placeholder="e.g. 9876543210"
                      value={newLead.phone} onChange={(e) => setNewLead({...newLead, phone: e.target.value})}
                      className="w-full p-2.5 rounded-lg border focus:ring-2 focus:outline-none transition-colors"
                      style={{ backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.text }}
                    />
                    {phoneConflict && (
                      <div className="mt-1.5 p-2 rounded-lg border text-[11px] font-bold"
                        style={{ backgroundColor: '#fee2e2', borderColor: '#fca5a5', color: '#b91c1c' }}>
                        <span>⚠️ Mobile number pehle se hi added hai: <b>{phoneConflict.name}</b>.</span>
                        {phoneConflict.assignedToName ? (
                          <span> Assigned: <b className="capitalize">{phoneConflict.assignedToName}</b> ({phoneConflict.assignedToRole || 'sales'})</span>
                        ) : (
                          <span> (Not assigned)</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-bold mb-1.5" style={{ color: themeColors.text }}>Email</label>
                    <input 
                      type="email" placeholder="e.g. email@example.com"
                      value={newLead.email} onChange={(e) => setNewLead({...newLead, email: e.target.value})}
                      className="w-full p-2.5 rounded-lg border focus:ring-2 focus:outline-none transition-colors"
                      style={{ backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.text }}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold mb-1.5" style={{ color: themeColors.text }}>Address</label>
                    <input 
                      type="text" placeholder="e.g. 123 Main St"
                      value={newLead.address || ''} onChange={(e) => setNewLead({...newLead, address: e.target.value})}
                      className="w-full p-2.5 rounded-lg border focus:ring-2 focus:outline-none transition-colors"
                      style={{ backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.text }}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold mb-1.5" style={{ color: themeColors.text }}>Lead Source</label>
                    <div className="relative">
                      <select 
                        value={newLead.source} onChange={(e) => setNewLead({...newLead, source: e.target.value})}
                        className="w-full p-2.5 rounded-lg border focus:ring-2 focus:outline-none transition-colors appearance-none"
                        style={{ backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.text }}
                      >
                        <option value="">Select Source...</option>
                        {settings.leadSources?.map(src => <option key={src} value={src}>{src}</option>)}
                      </select>
                      <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none" style={{ color: themeColors.textSecondary }}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold mb-1.5" style={{ color: themeColors.text }}>Priority</label>
                    <div className="relative">
                      <select 
                        value={newLead.priority} onChange={(e) => setNewLead({...newLead, priority: e.target.value})}
                        className="w-full p-2.5 rounded-lg border focus:ring-2 focus:outline-none transition-colors appearance-none"
                        style={{ backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.text }}
                      >
                        <option value="">Select Priority...</option>
                        {settings.priorities?.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                      </select>
                      <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none" style={{ color: themeColors.textSecondary }}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold mb-1.5" style={{ color: themeColors.text }}>Assign To (Optional)</label>
                  <SearchableSelect
                    options={[
                      { value: "", label: "Do not assign yet" },
                      ...staffList.map((staff) => ({
                        value: staff._id,
                        label: `${staff.name} (${staff.role.toUpperCase()})`,
                      })),
                    ]}
                    value={newLead.assignedTo || ""}
                    onChange={(val) => setNewLead({ ...newLead, assignedTo: val })}
                    placeholder="Search member name..."
                    defaultLabel="Do not assign yet"
                    icon={FaUser}
                    themeColors={themeColors}
                    className="w-full"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 p-5 border-t shrink-0" style={{ borderColor: themeColors.border, backgroundColor: themeColors.surface }}>
                <button 
                  type="button" onClick={() => setIsAddModalOpen(false)}
                  className="px-5 py-2.5 rounded-lg font-medium transition-colors border hover:bg-black/5 dark:hover:bg-white/5"
                  style={{ color: themeColors.text, borderColor: themeColors.border }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" disabled={isAdding}
                  className="px-5 py-2.5 rounded-lg font-medium transition-transform active:scale-95 disabled:opacity-70 flex items-center gap-2 shadow-md hover:shadow-lg"
                  style={{ backgroundColor: themeColors.primary, color: themeColors.onPrimary }}
                >
                  {isAdding ? <div className="w-4 h-4 rounded-full border-2 border-t-transparent animate-spin"></div> : <FaPlus />}
                  {isAdding ? 'Saving...' : 'Save Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Lead Modal */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div 
            className="w-full max-w-md rounded-xl shadow-2xl overflow-hidden"
            style={{ backgroundColor: themeColors.surface, borderColor: themeColors.border, borderWidth: '1px' }}
          >
            <div className="flex justify-between items-center p-4 border-b" style={{ borderColor: themeColors.border }}>
              <h2 className="text-lg font-semibold" style={{ color: themeColors.text }}>Assign Lead</h2>
              <button onClick={() => setIsAssignModalOpen(false)} className="p-2 rounded-full hover:bg-black/5" style={{ color: themeColors.textSecondary }}>
                <FaTimes />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <p style={{ color: themeColors.text }} className="font-medium">
                  Select a team member for <span className="font-bold">{selectedLead?.name}</span>
                </p>
                <p className="text-xs mt-1" style={{ color: themeColors.textSecondary }}>
                  This will transfer the lead to the selected user's panel.
                </p>
              </div>

              <div>
                <label className="block text-sm font-bold mb-2" style={{ color: themeColors.text }}>Team Member</label>
                <SearchableSelect
                  options={staffList.map((staff) => ({
                    value: staff._id,
                    label: `${staff.name} (${staff.role.toUpperCase()})`,
                  }))}
                  value={selectedAssigneeId}
                  onChange={(val) => setSelectedAssigneeId(val)}
                  placeholder="Search member name..."
                  defaultLabel="Choose a user..."
                  icon={FaUser}
                  themeColors={themeColors}
                  className="w-full"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 p-4 border-t bg-black/5 dark:bg-white/5" style={{ borderColor: themeColors.border }}>
              <button 
                onClick={() => setIsAssignModalOpen(false)}
                className="px-4 py-2 rounded-lg font-medium transition-colors border hover:bg-black/5 dark:hover:bg-white/5"
                style={{ color: themeColors.text, borderColor: themeColors.border }}
              >
                Cancel
              </button>
              <button 
                onClick={handleAssignLead}
                disabled={isAssigning}
                className="px-4 py-2 rounded-lg font-medium transition-transform active:scale-95 disabled:opacity-70 flex items-center gap-2"
                style={{ backgroundColor: themeColors.primary, color: themeColors.onPrimary }}
              >
                {isAssigning ? <div className="w-4 h-4 rounded-full border-2 border-t-transparent animate-spin"></div> : null}
                {isAssigning ? 'Assigning...' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remarks History Modal */}
      {isHistoryModalOpen && historyLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div 
            className="w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
            style={{ backgroundColor: themeColors.surface, borderColor: themeColors.border, borderWidth: '1px' }}
          >
            <div className="flex justify-between items-center p-5 border-b shrink-0" style={{ borderColor: themeColors.border }}>
              <div>
                <h2 className="text-xl font-bold" style={{ color: themeColors.text }}>Lead Complete Information & History</h2>
                <p className="text-xs mt-1" style={{ color: themeColors.textSecondary }}>
                  Full profile details and timeline logs
                </p>
              </div>
              <button onClick={closeHistoryModal} className="p-2 rounded-full hover:bg-black/5" style={{ color: themeColors.textSecondary }}>
                <FaTimes />
              </button>
            </div>
            
            <div className="flex-1 flex flex-col md:flex-row overflow-y-auto custom-scrollbar">
              {/* Left Side: Complete Lead Details */}
              <div className="w-full md:w-1/2 p-6 border-r flex flex-col gap-5 bg-black/[0.01]" style={{ borderColor: themeColors.border }}>
                <h3 className="text-sm font-bold uppercase tracking-wider mb-1" style={{ color: themeColors.primary }}>Lead Details</h3>
                
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="block font-semibold opacity-75 mb-1" style={{ color: themeColors.textSecondary }}>Name</span>
                    <span className="text-sm font-bold" style={{ color: themeColors.text }}>{historyLead.name}</span>
                  </div>
                  <div>
                    <span className="block font-semibold opacity-75 mb-1" style={{ color: themeColors.textSecondary }}>Phone</span>
                    <span className="text-sm font-medium" style={{ color: themeColors.text }}>{historyLead.phone}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="block font-semibold opacity-75 mb-1" style={{ color: themeColors.textSecondary }}>Email</span>
                    <span className="text-sm font-medium truncate block" style={{ color: themeColors.text }}>{historyLead.email || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="block font-semibold opacity-75 mb-1" style={{ color: themeColors.textSecondary }}>Status</span>
                    <span className="px-2 py-1 rounded-md text-[10px] font-bold uppercase inline-block" style={{ backgroundColor: `${themeColors.primary}20`, color: themeColors.primary }}>
                      {historyLead.status?.replace('_', ' ')}
                    </span>
                  </div>
                  <div>
                    <span className="block font-semibold opacity-75 mb-1" style={{ color: themeColors.textSecondary }}>Priority</span>
                    <span className="px-2 py-1 rounded-md text-[10px] font-bold uppercase inline-block bg-orange-100 text-orange-700">
                      {historyLead.priority || 'Normal'}
                    </span>
                  </div>
                  <div>
                    <span className="block font-semibold opacity-75 mb-1" style={{ color: themeColors.textSecondary }}>Source</span>
                    <span className="text-sm font-medium" style={{ color: themeColors.text }}>{historyLead.source || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="block font-semibold opacity-75 mb-1" style={{ color: themeColors.textSecondary }}>Assigned To</span>
                    <span className="text-sm font-medium" style={{ color: themeColors.text }}>{historyLead.assignedTo?.name || 'Unassigned'}</span>
                  </div>
                  <div>
                    <span className="block font-semibold opacity-75 mb-1" style={{ color: themeColors.textSecondary }}>Deal Value</span>
                    <span className="text-sm font-bold text-emerald-600">₹{historyLead.dealValue?.toLocaleString() || 0}</span>
                  </div>
                  <div>
                    <span className="block font-semibold opacity-75 mb-1" style={{ color: themeColors.textSecondary }}>Amount Paid</span>
                    <span className="text-sm font-bold text-green-600">₹{historyLead.amountPaid?.toLocaleString() || 0}</span>
                  </div>
                  <div>
                    <span className="block font-semibold opacity-75 mb-1" style={{ color: themeColors.textSecondary }}>Amount Pending</span>
                    <span className="text-sm font-bold text-rose-600">₹{historyLead.pendingAmount?.toLocaleString() || historyLead.pendingAmount === 0 ? historyLead.pendingAmount : (historyLead.dealValue - historyLead.amountPaid || 0)}</span>
                  </div>
                  <div>
                    <span className="block font-semibold opacity-75 mb-1" style={{ color: themeColors.textSecondary }}>Expected Delivery</span>
                    <span className="text-sm font-medium" style={{ color: themeColors.text }}>{historyLead.expectedDeliveryDate ? new Date(historyLead.expectedDeliveryDate).toLocaleDateString() : 'N/A'}</span>
                  </div>
                   {historyLead.items && historyLead.items.length > 0 ? (
                    <div className="col-span-2 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                      <span className="block font-bold text-xs text-amber-700 uppercase tracking-wider mb-2">
                        Confirmed Products ({historyLead.items.length} {historyLead.items.length === 1 ? 'Item' : 'Items'})
                      </span>
                      <div className="space-y-1.5">
                        {historyLead.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between items-center text-xs bg-white/70 p-2 rounded-lg border border-amber-100">
                            <div>
                              <span className="font-bold text-gray-900">{it.name || it.productId?.name || `Item ${idx + 1}`}</span>
                              <span className="text-gray-500 ml-2">Qty: {it.quantity || 1} {it.price ? `(₹${it.price.toLocaleString()})` : ''}</span>
                            </div>
                            {it.price > 0 && (
                              <span className="font-bold text-amber-600">₹{((it.price || 0) * (it.quantity || 1)).toLocaleString()}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : historyLead.productId ? (
                    <div className="col-span-2 p-3 bg-blue-50 border border-blue-100 rounded-xl">
                      <span className="block font-bold text-xs text-blue-600 uppercase tracking-wider mb-1">Catalog Product (Stock Connected)</span>
                      <span className="text-sm font-black text-gray-800">{historyLead.productId.name} (SKU: {historyLead.productId.sku}) [Qty: {historyLead.productQuantity || 1}]</span>
                    </div>
                  ) : null}
                  {historyLead.productDetails && (
                    <div className="col-span-2">
                      <span className="block font-semibold opacity-75 mb-1" style={{ color: themeColors.textSecondary }}>Product Description Details</span>
                      <span className="text-xs font-medium leading-relaxed block" style={{ color: themeColors.text }}>{historyLead.productDetails}</span>
                    </div>
                  )}
                  <div className="col-span-2">
                    <span className="block font-semibold opacity-75 mb-1" style={{ color: themeColors.textSecondary }}>Address</span>
                    <span className="text-xs font-medium leading-relaxed block whitespace-pre-wrap" style={{ color: themeColors.text }}>{historyLead.address || 'No address details provided.'}</span>
                  </div>
                  {historyLead.installationProofUrl && (
                    <div className="col-span-2">
                      <span className="block font-semibold opacity-75 mb-1.5" style={{ color: themeColors.textSecondary }}>Installation Proof</span>
                      <a href={`${import.meta.env.VITE_API_BASE_URL.replace('/api/v1', '')}${historyLead.installationProofUrl}`} target="_blank" rel="noopener noreferrer">
                        <img 
                          src={`${import.meta.env.VITE_API_BASE_URL.replace('/api/v1', '')}${historyLead.installationProofUrl}`} 
                          alt="Proof" 
                          className="w-24 h-24 object-cover rounded border hover:scale-105 transition-transform"
                        />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Side: Remarks History & Add Super Admin Remark */}
              <div className="w-full md:w-1/2 p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: themeColors.primary }}>
                    Remarks History ({historyLead.remarks?.length || 0})
                  </h3>
                  <span className="text-[11px] font-semibold" style={{ color: themeColors.textSecondary }}>
                    Latest first
                  </span>
                </div>
                
                {/* Scrollable Timeline */}
                <div className="overflow-y-auto max-h-[36vh] pr-2 custom-scrollbar flex-1">
                  {historyLead.remarks && historyLead.remarks.length > 0 ? (
                    <div className="space-y-3.5">
                      {/* Reverse remarks array to show latest first */}
                      {[...historyLead.remarks].reverse().map((remark, idx) => (
                        <div key={idx} className="relative pl-6 pb-2 border-l-2 last:border-l-0 last:pb-0" style={{ borderColor: themeColors.border }}>
                          <div className="absolute -left-[5px] top-0 w-2 h-2 rounded-full ring-4" style={{ backgroundColor: themeColors.primary, ringColor: themeColors.surface }}></div>
                          <div className="p-3 rounded-xl border shadow-xs" style={{ backgroundColor: themeColors.background, borderColor: themeColors.border }}>
                            <div className="flex justify-between items-start gap-4 mb-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ backgroundColor: `${themeColors.primary}15`, color: themeColors.primary }}>
                                {remark.createdAt ? new Date(remark.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }) : 'Unknown Date'}
                              </span>
                              {remark.addedBy && (
                                <span className="text-[11px] font-bold text-gray-500">By {remark.addedBy.name || remark.addedBy}</span>
                              )}
                            </div>
                            <p className="text-xs leading-relaxed whitespace-pre-wrap font-medium" style={{ color: themeColors.text }}>
                              {remark.note}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="italic text-xs" style={{ color: themeColors.textSecondary }}>No remarks history available for this lead.</p>
                    </div>
                  )}
                </div>

                {/* Superadmin Add Remark Form Card */}
                <div className="pt-3 border-t mt-auto" style={{ borderColor: themeColors.border }}>
                  <div className="flex items-center gap-1.5 mb-2">
                    <FaPlus className="text-xs" style={{ color: themeColors.primary }} />
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: themeColors.text }}>
                      Add Super Admin Remark
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    <textarea
                      rows={2}
                      value={newRemarkText}
                      onChange={(e) => setNewRemarkText(e.target.value)}
                      placeholder="Enter remark, customer discussion notes, or admin instructions..."
                      className="w-full p-2.5 rounded-xl border text-xs focus:outline-none focus:ring-2 resize-none"
                      style={{
                        backgroundColor: themeColors.background,
                        borderColor: themeColors.border,
                        color: themeColors.text,
                      }}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex-1 min-w-[130px]">
                        <select
                          value={newRemarkStatus}
                          onChange={(e) => setNewRemarkStatus(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold focus:outline-none"
                          style={{
                            backgroundColor: themeColors.background,
                            borderColor: themeColors.border,
                            color: themeColors.text,
                          }}
                        >
                          <option value="">Keep Status ({historyLead.status?.replace('_', ' ')})</option>
                          <option value="new">New</option>
                          <option value="assigned">Assigned</option>
                          <option value="interested">Interested</option>
                          <option value="callback">Callback</option>
                          <option value="ringing">Ringing</option>
                          <option value="busy">Busy</option>
                          <option value="not_interested">Not Interested</option>
                          <option value="converted">Converted</option>
                          <option value="closed">Closed</option>
                        </select>
                      </div>
                      <div className="flex-1 min-w-[130px]">
                        <input
                          type="datetime-local"
                          value={newFollowUpDate}
                          onChange={(e) => setNewFollowUpDate(e.target.value)}
                          title="Optional Next Follow-up Date & Time"
                          className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-medium focus:outline-none"
                          style={{
                            backgroundColor: themeColors.background,
                            borderColor: themeColors.border,
                            color: themeColors.text,
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={isSubmittingRemark || !newRemarkText.trim()}
                        onClick={handleAddSuperAdminRemark}
                        className="px-4 py-1.5 rounded-lg text-xs font-bold text-white shadow-sm hover:opacity-90 transition-all flex items-center gap-1.5 disabled:opacity-50 shrink-0"
                        style={{ backgroundColor: themeColors.primary }}
                      >
                        {isSubmittingRemark ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Adding...
                          </>
                        ) : (
                          <>
                            <FaPlus className="text-[10px]" /> Add Remark
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-4 border-t flex justify-end" style={{ borderColor: themeColors.border, backgroundColor: themeColors.background }}>
              <button
                onClick={closeHistoryModal}
                className="px-6 py-2 rounded-lg text-sm font-bold transition-all hover:opacity-90 text-white"
                style={{ backgroundColor: themeColors.primary }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Upload Modal */}
      {isBulkUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div 
            className="w-full max-w-md rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-slide-up"
            style={{ backgroundColor: themeColors.surface, border: `1px solid ${themeColors.border}` }}
          >
            <div className="flex justify-between items-center p-5 border-b" style={{ borderColor: themeColors.border }}>
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: themeColors.text }}>
                  <FaUpload style={{ color: themeColors.primary }} /> Bulk Upload Leads
                </h2>
                <p className="text-xs mt-1" style={{ color: themeColors.textSecondary }}>Upload leads via CSV file</p>
              </div>
              <button onClick={() => { setIsBulkUploadModalOpen(false); setBulkFile(null); }} className="p-2 rounded-full hover:bg-black/5" style={{ color: themeColors.textSecondary }}>
                <FaTimes />
              </button>
            </div>
            
            <form onSubmit={handleBulkUploadSubmit} className="p-6">
              <div className="mb-6">
                <div 
                  className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                  style={{ borderColor: themeColors.border }}
                  onClick={() => document.getElementById('csvUploadInput').click()}
                >
                  <input 
                    id="csvUploadInput"
                    type="file" 
                    accept=".csv" 
                    className="hidden" 
                    onChange={(e) => setBulkFile(e.target.files[0])}
                  />
                  <FaFileCsv className="text-4xl mx-auto mb-3" style={{ color: themeColors.primary }} />
                  <p className="font-medium mb-1" style={{ color: themeColors.text }}>
                    {bulkFile ? bulkFile.name : "Click to select a CSV file"}
                  </p>
                  <p className="text-xs" style={{ color: themeColors.textSecondary }}>
                    {bulkFile ? `${(bulkFile.size / 1024).toFixed(2)} KB` : "Only .csv files are supported"}
                  </p>
                </div>
              </div>

              <div className="mb-6 flex justify-between items-center bg-black/5 dark:bg-white/5 p-4 rounded-xl">
                <div>
                  <p className="font-semibold text-sm" style={{ color: themeColors.text }}>Need a template?</p>
                  <p className="text-xs mt-0.5" style={{ color: themeColors.textSecondary }}>Download sample CSV format</p>
                </div>
                <button 
                  type="button"
                  onClick={handleDownloadSample}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                  style={{ backgroundColor: themeColors.surface, color: themeColors.primary, border: `1px solid ${themeColors.border}` }}
                >
                  <FaDownload /> Download
                </button>
              </div>

              <div className="mb-6 p-4 rounded-xl text-xs space-y-1.5" style={{ backgroundColor: `${themeColors.primary}10`, color: themeColors.text }}>
                <p className="font-bold text-sm mb-2" style={{ color: themeColors.primary }}>Column Instructions:</p>
                <ul className="list-disc pl-4 space-y-1.5 opacity-90">
                  <li><b style={{ color: themeColors.primary }}>phone:</b> Required field.</li>
                  <li><b style={{ color: themeColors.primary }}>assignedTo:</b> Enter the exact <b>Email ID</b> of the User or Admin to direct assign.</li>
                  <li><b style={{ color: themeColors.primary }}>status:</b> new, assigned, interested, in_process, converted, closed, not_interested.</li>
                  <li><b style={{ color: themeColors.primary }}>priority:</b> high, medium, low.</li>
                  <li><b style={{ color: themeColors.primary }}>name, tags, remark, source, email:</b> Optional free text fields.</li>
                </ul>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t" style={{ borderColor: themeColors.border }}>
                <button 
                  type="button"
                  onClick={() => { setIsBulkUploadModalOpen(false); setBulkFile(null); }}
                  className="px-4 py-2 rounded-lg font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                  style={{ color: themeColors.text }}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isUploading || !bulkFile}
                  className="px-6 py-2 rounded-lg font-medium transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 hover:shadow-lg"
                  style={{ backgroundColor: themeColors.primary, color: themeColors.onPrimary }}
                >
                  {isUploading ? (
                    <><div className="w-4 h-4 rounded-full border-2 border-t-transparent animate-spin"></div> Uploading...</>
                  ) : (
                    <><FaUpload /> Upload Leads</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <WhatsAppChooserModal link={waModalLead?.integrations?.whatsappLink} phone={waModalLead?.phone} isOpen={!!waModalLead} onClose={() => setWaModalLead(null)} />
    </div>
  );
};

export default memo(LeadManagement);
