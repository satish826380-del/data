import React, { useRef, useState } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { Upload, FileText, CheckCircle2, Sparkles, FileSpreadsheet } from 'lucide-react';

const CSVUploader = ({ onDataLoaded, onError }) => {
    const fileInputRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isParsing, setIsParsing] = useState(false);
    const [parseProgress, setParseProgress] = useState(0);

    const handleFileUpload = (file) => {
        if (!file) return;
        if (file.size > 100 * 1024 * 1024) {
            onError("File is too large (>100MB).");
            return;
        }

        setIsParsing(true);
        setParseProgress(0);
        onError(null);

        const isExcel = file.name.match(/\.(xlsx|xls)$/i);
        const reader = new FileReader();

        reader.onprogress = (event) => {
            if (event.lengthComputable) {
                setParseProgress(Math.round((event.loaded / event.total) * 60));
            }
        };

        reader.onload = (e) => {
            const data = e.target.result;
            setParseProgress(70);

            try {
                if (isExcel) {
                    processExcel(data);
                } else {
                    processCSV(data);
                }
            } catch (err) {
                setIsParsing(false);
                onError("Failed to process file.");
            }
        };

        reader.onerror = () => {
            setIsParsing(false);
            onError("Failed to read file.");
        };

        if (isExcel) {
            reader.readAsArrayBuffer(file);
        } else {
            reader.readAsText(file);
        }
    };

    const processExcel = (buffer) => {
        try {
            const workbook = XLSX.read(buffer, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];

            // Try default parsing
            let jsonData = XLSX.utils.sheet_to_json(worksheet, { raw: false, dateNF: 'yyyy-mm-dd' });

            // If the first row has many empty keys or doesn't look like data, 
            // try searching for a better header row (useful for files with metadata at top)
            if (jsonData.length > 0) {
                const firstRowKeys = Object.keys(jsonData[0]);
                const emptyKeys = firstRowKeys.filter(k => k.startsWith('__EMPTY'));

                // If more than 50% of keys are "EMPTY", search for a better start
                if (emptyKeys.length > firstRowKeys.length * 0.5) {
                    for (let rowIdx = 1; rowIdx < 20; rowIdx++) {
                        const testData = XLSX.utils.sheet_to_json(worksheet, {
                            raw: false,
                            range: rowIdx,
                            dateNF: 'yyyy-mm-dd'
                        });
                        if (testData.length > 0) {
                            const keys = Object.keys(testData[0]);
                            const badKeys = keys.filter(k => k.startsWith('__EMPTY'));
                            if (badKeys.length < keys.length * 0.3) {
                                jsonData = testData;
                                break;
                            }
                        }
                    }
                }
            }

            setParseProgress(100);
            setIsParsing(false);

            if (!jsonData || jsonData.length === 0) { onError('File appears empty.'); return; }
            onDataLoaded(jsonData, Object.keys(jsonData[0]));

        } catch (err) {
            console.error(err);
            setIsParsing(false);
            onError("Excel parsing failed. Check file format.");
        }
    };

    const processCSV = (text) => {
        Papa.parse(text, {
            header: true,
            dynamicTyping: false,
            skipEmptyLines: 'greedy',
            transformHeader: (h) => h.trim(),
            complete: (results) => {
                setParseProgress(100);
                setIsParsing(false);
                if (!results.data || results.data.length === 0) { onError('Content empty.'); return; }
                if (!results.meta.fields) { onError('No headers found.'); return; }
                onDataLoaded(results.data, results.meta.fields);
            },
            error: (err) => {
                setIsParsing(false);
                onError(`CSV Error: ${err.message}`);
            }
        });
    };

    return (
        <div
            className={`relative flex flex-col items-center justify-center min-h-[300px] p-8 border-2 border-dashed rounded-[32px] transition-all duration-300 cursor-pointer group select-none ${isDragging
                ? 'border-[#4C51BF] bg-indigo-50 scale-[1.02]'
                : 'border-slate-200 bg-slate-50/50 hover:bg-white hover:border-indigo-300 hover:shadow-lg'
                }`}
            onClick={() => fileInputRef.current?.click()}
            onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFileUpload(e.dataTransfer.files[0]); }}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
        >
            <input type="file" ref={fileInputRef} onChange={(e) => handleFileUpload(e.target.files[0])} accept=".csv,.txt,.xls,.xlsx" className="hidden" />

            {isParsing && (
                <div className="absolute inset-0 bg-white/90 backdrop-blur-md z-20 flex items-center justify-center rounded-[30px] animate-in fade-in duration-200">
                    <div className="flex flex-col items-center p-6">
                        <div className="w-12 h-12 border-4 border-[#4C51BF] border-t-transparent rounded-full animate-spin mb-4"></div>
                        <p className="text-slate-600 font-bold">Processing...</p>
                    </div>
                </div>
            )}

            <div className={`w-16 h-16 mb-4 rounded-2xl flex items-center justify-center transition-all duration-300 ${isDragging ? 'bg-[#4C51BF] text-white scale-110' : 'bg-indigo-100 text-[#4C51BF] group-hover:bg-[#4C51BF] group-hover:text-white group-hover:scale-110'}`}>
                {isDragging ? <FileSpreadsheet className="w-8 h-8" /> : <Upload className="w-8 h-8" />}
            </div>

            <div className="text-center space-y-2">
                <h2 className="text-xl font-bold text-slate-800">
                    {isDragging ? 'Drop to Analyze' : 'Upload Spreadsheet'}
                </h2>
                <p className="text-slate-400 text-sm">
                    Supports CSV, Excel (.xlsx, .xls)
                </p>
            </div>
        </div>
    );
};

export default CSVUploader;
