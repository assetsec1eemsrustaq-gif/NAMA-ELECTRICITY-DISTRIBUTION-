
"use client";
import { useState, useEffect, useRef } from "react";
import {
  ChevronDown,
  UploadCloud,
  Search,
  Download,
  Edit,
  Trash,
  Plus,
  RefreshCw,
  FileText,
  File,
} from "lucide-react";
import { formData } from "./form-data";
import Image from 'next/image';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

export default function Home() {
  const [beforePhoto, setBeforePhoto] = useState(null);
  const [afterPhoto, setAfterPhoto] = useState(null);
  
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [teamName, setTeamName] = useState("");
  const [categories, setCategories] = useState("");
  const [ss, setSs] = useState("");
  const [place, setPlace] = useState("");
  const [feederName, setFeederName] = useState("");
  const [txNo, setTxNo] = useState("");
  const [mtrNos, setMtrNos] = useState("");
  const [location, setLocation] = useState("");
  const [remark, setRemark] = useState("");

  const [selectedLineOf, setSelectedLineOf] = useState("");
  const [selectedIssue, setSelectedIssue] = useState("");
  const [selectedMaterial, setSelectedMaterial] = useState("");
  const [issues, setIssues] = useState([]);
  const [materials, setMaterials] = useState([]);
  
  const [workRecords, setWorkRecords] = useState([]);
  const [deletedRecords, setDeletedRecords] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRecords, setSelectedRecords] = useState(new Set());

  const beforePhotoRef = useRef(null);
  const afterPhotoRef = useRef(null);

  useEffect(() => {
    const savedRecords = localStorage.getItem('workRecords');
    if (savedRecords) {
      setWorkRecords(JSON.parse(savedRecords));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('workRecords', JSON.stringify(workRecords));
  }, [workRecords]);

  const handleBeforePhotoChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setBeforePhoto(event.target.result);
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleAfterPhotoChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setAfterPhoto(event.target.result);
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleLineOfChange = (e) => {
    const lineOf = e.target.value;
    setSelectedLineOf(lineOf);
    setSelectedIssue("");
    setIssues(lineOf ? Object.keys(formData[lineOf]) : []);
    setMaterials([]);
  };

  const handleIssueChange = (e) => {
    const issue = e.target.value;
    setSelectedIssue(issue);
    setMaterials(issue ? formData[selectedLineOf][issue] : []);
  };

  const clearForm = () => {
    setDate(new Date().toISOString().split('T')[0]);
    setTeamName("");
    setCategories("");
    setSs("");
    setPlace("");
    setFeederName("");
    setTxNo("");
    setSelectedLineOf("");
    setSelectedIssue("");
    setSelectedMaterial("");
    setMtrNos("");
    setLocation("");
    setRemark("");
    setBeforePhoto(null);
    setAfterPhoto(null);
    if (beforePhotoRef.current) beforePhotoRef.current.value = "";
    if (afterPhotoRef.current) afterPhotoRef.current.value = "";
    setEditingIndex(null);
  };

  const handleSaveRecord = () => {
    const newRecord = {
      date,
      teamName,
      place,
      feederName,
      txNo,
      line: selectedLineOf,
      issue: selectedIssue,
      materials: selectedMaterial,
      mtrNos,
      location,
      beforePhoto,
      afterPhoto,
      remark,
    };

    if (editingIndex !== null) {
      const updatedRecords = [...workRecords];
      updatedRecords[editingIndex] = newRecord;
      setWorkRecords(updatedRecords);
    } else {
      setWorkRecords([...workRecords, newRecord]);
    }
    clearForm();
  };

  const handleEditRecord = (index) => {
    const recordToEdit = filteredRecords[index];
    const originalIndex = workRecords.findIndex(record => record === recordToEdit);

    setDate(recordToEdit.date);
    setTeamName(recordToEdit.teamName);
    setPlace(recordToEdit.place);
    setFeederName(recordToEdit.feederName);
    setTxNo(recordToEdit.txNo);
    setSelectedLineOf(recordToEdit.line);
    setIssues(recordToEdit.line ? Object.keys(formData[recordToEdit.line]) : []);
    setSelectedIssue(recordToEdit.issue);
    setMaterials(recordToEdit.issue ? formData[recordToEdit.line][recordToEdit.issue] : []);
    setSelectedMaterial(recordToEdit.materials);
    setMtrNos(recordToEdit.mtrNos);
    setLocation(recordToEdit.location);
    setBeforePhoto(recordToEdit.beforePhoto);
    setAfterPhoto(recordToEdit.afterPhoto);
    setRemark(recordToEdit.remark);
    setEditingIndex(originalIndex);
    window.scrollTo(0, 0);
  };

  const handleDeleteRecord = (index) => {
    const recordToDelete = filteredRecords[index];
    const originalIndex = workRecords.findIndex(record => record === recordToDelete);
    const updatedRecords = [...workRecords];
    updatedRecords.splice(originalIndex, 1);
    setWorkRecords(updatedRecords);
  };

  const handleDeleteAllRecords = () => {
    setDeletedRecords(workRecords);
    setWorkRecords([]);
  };

  const handleRecoverAllRecords = () => {
    setWorkRecords(deletedRecords);
    setDeletedRecords([]);
  };

  const handleDownloadAllPdf = () => {
    const doc = new jsPDF('l', 'mm', 'a4');
    doc.text("NAMA FIELDSIGHT", 14, 15);
    doc.text("NAMA ELECTRICITY DISTRIBUTION COMPANY - RUSTAQ", 14, 22);
    doc.text(`WORK RECORDS (${workRecords.length})`, 14, 29);

    const tableColumn = ["SL.NO.", "Date", "Team Name", "Place", "Feeder", "TX No", "Line", "Issue", "Materials", "MTR/NOS", "Location", "Before", "After", "Remark"];
    const tableRows = [];

    workRecords.forEach((record, index) => {
      const recordData = [
        index + 1,
        record.date,
        record.teamName,
        record.place,
        record.feederName,
        record.txNo,
        record.line,
        record.issue,
        record.materials,
        record.mtrNos,
        record.location,
        '', // Placeholder for before photo
        '', // Placeholder for after photo
        record.remark,
      ];
      tableRows.push(recordData);
    });

    doc.autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 35,
      didDrawCell: (data) => {
        const record = workRecords[data.row.index];
        if (data.column.index === 11 && record.beforePhoto) {
          doc.addImage(record.beforePhoto, 'JPEG', data.cell.x + 2, data.cell.y + 2, 15, 15);
        }
        if (data.column.index === 12 && record.afterPhoto) {
          doc.addImage(record.afterPhoto, 'JPEG', data.cell.x + 2, data.cell.y + 2, 15, 15);
        }
      },
      styles: {
        fontSize: 8,
        cellPadding: 1.5,
        valign: 'middle',
        halign: 'center',
      },
      headStyles: {
        fillColor: [22, 160, 133],
        textColor: 255,
        fontStyle: 'bold',
      },
       columnStyles: {
        11: { minCellWidth: 20 },
        12: { minCellWidth: 20 },
      },
    });

    doc.save("work-records.pdf");
  };

  const handleDownloadExcel = () => {
      const recordsToExport = workRecords.map((record, index) => {
      const { beforePhoto, afterPhoto, ...rest } = record;
      const uppercasedRecord = Object.entries(rest).reduce((acc, [key, value]) => {
        acc[key.toUpperCase()] = String(value).toUpperCase();
        return acc;
      }, {});
      return { 'SL.NO.': index + 1, ...uppercasedRecord };
    });

    const worksheet = XLSX.utils.json_to_sheet(recordsToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Work Records");
    XLSX.writeFile(workbook, "work-records.xlsx");
  };

  const filteredRecords = workRecords.filter(record => {
    const query = searchQuery.toLowerCase();
    return Object.values(record).some(value =>
      String(value).toLowerCase().includes(query)
    );
  });
  
    const handleSelectAll = (e) => {
    if (e.target.checked) {
      const allRecordIds = new Set(filteredRecords.map((_, i) => i));
      setSelectedRecords(allRecordIds);
    } else {
      setSelectedRecords(new Set());
    }
  };

  const handleSelectRecord = (index) => {
    const newSelectedRecords = new Set(selectedRecords);
    if (newSelectedRecords.has(index)) {
      newSelectedRecords.delete(index);
    } else {
      newSelectedRecords.add(index);
    }
    setSelectedRecords(newSelectedRecords);
  };


  return (
    <div className="bg-gray-100 min-h-screen font-sans">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl font-bold text-gray-800">NAMA FIELDSIGHT</h1>
          <p className="text-lg font-semibold">
            <span className="text-red-600">⚡ NAMA ELECTRICITY DISTRIBUTION COMPANY ⚡</span> - <span className="text-green-600">RUSTAQ</span>
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-8 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-12">
          <h2 className="text-3xl font-bold mb-2 text-gray-800">{editingIndex !== null ? "Edit Work Record" : "Create Work Record"}</h2>
          <p className="text-gray-500 mb-8">
            Fill in the details of the field work performed below.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Form fields */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"/>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Team Name</label>
              <div className="relative">
                <select value={teamName} onChange={(e) => setTeamName(e.target.value)} className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg appearance-none focus:ring-2 focus:ring-green-500">
                  <option value="">Select Team</option>
                  <option>RUSTAQ EMERGENCY</option>
                  <option>HAZAM EMERGENCY</option>
                  <option>HOQAIN EMERGENCY</option>
                  <option>KHAFDI EMERGENCY</option>
                  <option>AWABI EMERGENCY</option>
                  <option>RUSTAQ MAINTENANCE - 1</option>
                  <option>HAZAM MAINTENANCE - 2</option>
                  <option>RUSTAQ ASSET SECURITY - 1</option>
                  <option>HAZAM ASSET SECURITY - 2</option>
                  <option>OTHERS</option>
                </select>
                <ChevronDown className="h-5 w-5 text-gray-400 absolute right-3 top-3 pointer-events-none" />
              </div>
            </div>
            
             <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Place</label>
              <input type="text" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="e.g., Al Ghashab" className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"/>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Feeder Name</label>
              <input type="text" value={feederName} onChange={(e) => setFeederName(e.target.value)} placeholder="e.g., Al Ghashab Feeder 1" className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"/>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">TX No</label>
              <input type="text" value={txNo} onChange={(e) => setTxNo(e.target.value)} placeholder="e.g., TX-12345" className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"/>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Line Of</label>
              <div className="relative">
                <select value={selectedLineOf} onChange={handleLineOfChange} className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg appearance-none focus:ring-2 focus:ring-green-500">
                  <option value="">Select Line Type</option>
                  {Object.keys(formData).map((line) => (<option key={line} value={line}>{line}</option>))}
                </select>
                <ChevronDown className="h-5 w-5 text-gray-400 absolute right-3 top-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Issue</label>
              <div className="relative">
                <select value={selectedIssue} onChange={handleIssueChange} disabled={!selectedLineOf} className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg appearance-none focus:ring-2 focus:ring-green-500 disabled:bg-gray-200">
                  <option value="">Select Issue Type</option>
                  {issues.map((issue) => (<option key={issue} value={issue}>{issue}</option>))}
                </select>
                <ChevronDown className="h-5 w-5 text-gray-400 absolute right-3 top-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Materials</label>
              <div className="relative">
                <select value={selectedMaterial} onChange={(e) => setSelectedMaterial(e.target.value)} disabled={!selectedIssue} className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg appearance-none focus:ring-2 focus:ring-green-500 disabled:bg-gray-200">
                  <option value="">Select Material Type</option>
                  {materials.map((material) => (<option key={material} value={material}>{material}</option>))}
                </select>
                <ChevronDown className="h-5 w-5 text-gray-400 absolute right-3 top-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">MTR / NOS</label>
              <input type="text" value={mtrNos} onChange={(e) => setMtrNos(e.target.value)} placeholder="e.g., 50 mtr" className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"/>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
              <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g., GPS Coordinates or address" className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"/>
            </div>

            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Remark</label>
              <textarea rows="3" value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="Add any additional remarks here..." className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"></textarea>
            </div>
            
            {/* Photo uploads */}
            <div className="md:col-span-1 lg:col-span-1">
              <p className="text-sm font-medium text-gray-700 mb-2">Before Photo</p>
              <div className="flex justify-center items-center border-2 border-dashed border-gray-300 rounded-lg p-4 text-center h-48 relative">
                {beforePhoto ? (
                  <Image src={beforePhoto} alt="Before" layout="fill" objectFit="contain" className="rounded-lg" />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full">
                    <UploadCloud className="mx-auto h-12 w-12 text-gray-400" />
                    <label htmlFor="before-photo-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-green-600 hover:text-green-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-green-500 mt-2">
                      <span>Click to upload</span>
                      <input id="before-photo-upload" ref={beforePhotoRef} type="file" className="sr-only" onChange={handleBeforePhotoChange} accept="image/*" />
                    </label>
                    <p className="text-xs text-gray-500 mt-1">PNG, JPG, GIF up to 10MB</p>
                  </div>
                )}
              </div>
            </div>

            <div className="md:col-span-1 lg:col-span-1">
              <p className="text-sm font-medium text-gray-700 mb-2">After Photo</p>
              <div className="flex justify-center items-center border-2 border-dashed border-gray-300 rounded-lg p-4 text-center h-48 relative">
                {afterPhoto ? (
                  <Image src={afterPhoto} alt="After" layout="fill" objectFit="contain" className="rounded-lg" />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full">
                    <UploadCloud className="mx-auto h-12 w-12 text-gray-400" />
                    <label htmlFor="after-photo-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-green-600 hover:text-green-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-green-500 mt-2">
                      <span>Click to upload</span>
                      <input id="after-photo-upload" ref={afterPhotoRef} type="file" className="sr-only" onChange={handleAfterPhotoChange} accept="image/*" />
                    </label>
                    <p className="text-xs text-gray-500 mt-1">PNG, JPG, GIF up to 10MB</p>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <hr className="my-8 border-t border-gray-200" />

          <div className="flex items-center justify-start mt-8">
            <button onClick={handleSaveRecord} className="flex items-center bg-green-600 text-white font-bold py-3 px-6 rounded-lg shadow-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50 transition-transform transform hover:scale-105">
              <Plus className="h-5 w-5 mr-2" />
              {editingIndex !== null ? "Update Record" : "Save Record"}
            </button>
            <button onClick={clearForm} className="ml-4 bg-gray-200 text-gray-700 font-bold py-3 px-6 rounded-lg hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-opacity-50 transition-colors">
              Clear Form
            </button>
          </div>
        </div>

        {/* Work Records Table */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
            <h2 className="text-2xl font-bold text-gray-800">WORK RECORDS ({filteredRecords.length})</h2>
            <div className="relative">
              <input
                type="text"
                placeholder="Search records..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2 border rounded-full w-full md:w-64 lg:w-80 focus:ring-2 focus:ring-green-500"
              />
              <div className="absolute left-3 top-1/2 -translate-y-1/2">
                <Search className="w-5 h-5 text-gray-400" />
              </div>
            </div>
          </div>
          
           <div className="flex flex-wrap items-center justify-end gap-2 mb-4">
               <button onClick={handleDownloadAllPdf} className="flex items-center bg-red-500 text-white font-bold py-2 px-4 rounded-lg shadow-md hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-opacity-50 transition-transform transform hover:scale-105">
                  <FileText className="h-5 w-5 mr-2" />
                  Download PDF
                </button>
                <button onClick={handleDownloadExcel} className="flex items-center bg-blue-500 text-white font-bold py-2 px-4 rounded-lg shadow-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-50 transition-transform transform hover:scale-105">
                  <File className="h-5 w-5 mr-2" />
                  Download Excel
                </button>
                {deletedRecords.length > 0 ? (
                  <button onClick={handleRecoverAllRecords} className="flex items-center bg-yellow-500 text-white font-bold py-2 px-4 rounded-lg shadow-md hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:ring-opacity-50 transition-transform transform hover:scale-105">
                    <RefreshCw className="h-5 w-5 mr-2" />
                    Recover All
                  </button>
                ) : (
                  <button onClick={handleDeleteAllRecords} className="flex items-center bg-red-600 text-white font-bold py-2 px-4 rounded-lg shadow-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-50 transition-transform transform hover:scale-105">
                    <Trash className="h-5 w-5 mr-2" />
                    Delete All
                  </button>
                )}
            </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <input type="checkbox" onChange={handleSelectAll} className="form-checkbox h-5 w-5 text-green-600 rounded" />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SL.NO.</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Team Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Place</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Feeder</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">TX No</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Line</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Issue</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Materials</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">MTR/NOS</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Before Photo</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">After Photo</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Remark</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredRecords.map((record, index) => (
                  <tr key={index} className={`${selectedRecords.has(index) ? (index % 2 === 0 ? 'bg-red-100' : 'bg-green-100') : 'hover:bg-gray-50'} transition-colors`}>
                    <td className="px-6 py-4 whitespace-nowrap">
                       <input type="checkbox" checked={selectedRecords.has(index)} onChange={() => handleSelectRecord(index)} className="form-checkbox h-5 w-5 text-green-600 rounded" />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{index + 1}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{record.date}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{record.teamName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{record.place}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{record.feederName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{record.txNo}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{record.line}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{record.issue}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{record.materials}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{record.mtrNos}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{record.location}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {record.beforePhoto && <Image src={record.beforePhoto} alt="Before" width={60} height={60} className="rounded-md" />}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {record.afterPhoto && <Image src={record.afterPhoto} alt="After" width={60} height={60} className="rounded-md" />}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{record.remark}</td>
                    <td className="px-6 py-4 whitespace-nowrap space-x-2">
                      <button onClick={() => handleEditRecord(index)} className="p-2 border rounded-full hover:bg-blue-100 transition-colors duration-200">
                        <Edit className="w-5 h-5 text-blue-600" />
                      </button>
                      <button onClick={() => handleDeleteRecord(index)} className="p-2 border rounded-full hover:bg-red-100 transition-colors duration-200">
                        <Trash className="w-5 h-5 text-red-600" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
