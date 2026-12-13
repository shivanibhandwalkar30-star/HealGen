import React, { useState, useRef, useEffect } from 'react';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Loader2,
  RotateCcw,
  ShieldCheck,
  HelpCircle,
  BookOpen,
  ClipboardCheck,
  FileSearch,
} from 'lucide-react';
import { uploadReportFile, analyzeReviewedReport } from '../services/api';
import { FICTIONAL_SAMPLE_REPORTS } from '../data/sampleReports';
import { EmergencyAlertBanner } from '../components/DisclaimerBanner';

const ALLOWED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export default function ReportAnalyzerPage({
  initialSample,
  initialRecentItem,
  onClearInitialSelection,
  onAnalysisComplete,
  onAskAboutTerm,
}) {
  const fileInputRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [uploadMeta, setUploadMeta] = useState(null);
  const [reviewedText, setReviewedText] = useState('');
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);

  useEffect(() => {
    if (initialSample) {
      setErrorMsg('');
      setAnalysisResult(null);
      setConsentConfirmed(false);
      setReviewedText(initialSample.text);
      setUploadMeta({
        fileName: `${initialSample.title} (Fictional Sample)`,
        fileType: 'sample-text',
        extractionMethod: 'fictional-demonstration-sample',
        characterCount: initialSample.text.length,
        lineCount: initialSample.text.split('\n').length,
        warning: null,
      });
      onClearInitialSelection?.();
    }
  }, [initialSample, onClearInitialSelection]);

  useEffect(() => {
    if (initialRecentItem) {
      setErrorMsg('');
      setReviewedText(initialRecentItem.sourceText || '');
      setUploadMeta({
        fileName: initialRecentItem.title,
        fileType: initialRecentItem.fileType || 'reviewed-text',
        extractionMethod: initialRecentItem.extractionMethod || 'session-history',
        characterCount: (initialRecentItem.sourceText || '').length,
        lineCount: (initialRecentItem.sourceText || '').split('\n').length,
        warning: null,
      });
      setConsentConfirmed(true);
      setAnalysisResult(initialRecentItem.fullResponse);
      onClearInitialSelection?.();
    }
  }, [initialRecentItem, onClearInitialSelection]);

  const validateClientFile = (file) => {
    if (!file) return 'No file selected.';
    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!hasValidExt) {
      return 'Unsupported file type. Please upload a PDF, JPG, or PNG file.';
    }
    if (file.size > MAX_SIZE_BYTES) {
      return 'File exceeds the 10 MB size limit. Please upload a smaller report.';
    }
    if (file.size === 0) {
      return 'The selected file is empty.';
    }
    return null;
  };

  const handleFileUpload = async (file) => {
    const clientValidationError = validateClientFile(file);
    if (clientValidationError) {
      setErrorMsg(clientValidationError);
      return;
    }

    setErrorMsg('');
    setAnalysisResult(null);
    setConsentConfirmed(false);
    setIsExtracting(true);

    try {
      const data = await uploadReportFile(file);
      setUploadMeta({
        fileName: data.fileName,
        fileType: data.fileType,
        fileSizeBytes: data.fileSizeBytes,
        extractionMethod: data.extractionMethod,
        pageCount: data.pageCount,
        ocrConfidence: data.ocrConfidence,
        characterCount: data.characterCount,
        lineCount: data.lineCount,
        warning: data.warning,
        privacyNotice: data.privacyNotice,
      });
      setReviewedText(data.extractedText || '');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to extract text from the uploaded file.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handleLoadSample = (sample) => {
    setErrorMsg('');
    setAnalysisResult(null);
    setConsentConfirmed(false);
    setReviewedText(sample.text);
    setUploadMeta({
      fileName: `${sample.title} (Fictional Sample)`,
      fileType: 'sample-text',
      extractionMethod: 'fictional-demonstration-sample',
      characterCount: sample.text.length,
      lineCount: sample.text.split('\n').length,
      warning: null,
    });
  };

  const handleAnalyze = async () => {
    setErrorMsg('');
    if (!reviewedText.trim() || reviewedText.trim().length < 15) {
      setErrorMsg('Please review or enter at least 15 characters of report text before analyzing.');
      return;
    }
    if (!consentConfirmed) {
      setErrorMsg(
        'Please confirm consent using the checkbox before sending the reviewed report text for AI explanation.'
      );
      return;
    }

    setIsAnalyzing(true);
    try {
      const result = await analyzeReviewedReport(reviewedText, consentConfirmed);
      setAnalysisResult(result);

      onAnalysisComplete?.({
        id: `${Date.now()}`,
        title: uploadMeta?.fileName || 'Reviewed Medical Report',
        fileType: uploadMeta?.fileType || 'text',
        extractionMethod: uploadMeta?.extractionMethod || 'manual-review',
        analyzedAt: result.analyzedAt,
        summary: result.analysis?.plainEnglishSummary || '',
        itemCount: result.analysis?.reportedItems?.length || 0,
        sourceText: reviewedText,
        fullResponse: result,
      });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to analyze the medical report.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setUploadMeta(null);
    setReviewedText('');
    setConsentConfirmed(false);
    setAnalysisResult(null);
    setErrorMsg('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const currentStep = analysisResult ? 3 : uploadMeta || reviewedText ? 2 : 1;

  return (
    <div className="space-y-6">
      {/* Header & Step Progress */}
      <div className="heal-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Medical Report Upload & AI Explainer
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Extract text from PDF or scanned JPG/PNG reports, review it for accuracy, and
              receive an educational plain-English breakdown.
            </p>
          </div>
          {(uploadMeta || reviewedText || analysisResult) && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Start New Report
            </button>
          )}
        </div>

        {/* 3-Step Indicator */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { num: 1, title: 'Upload PDF or Image', desc: 'In-memory PDF / OCR extraction' },
            { num: 2, title: 'Review Extracted Text', desc: 'Verify values & confirm consent' },
            { num: 3, title: 'AI Educational Explanation', desc: 'Values vs. plain-English notes' },
          ].map((step) => {
            const active = currentStep === step.num;
            const done = currentStep > step.num;
            return (
              <div
                key={step.num}
                className={`p-3.5 rounded-xl border flex items-center gap-3 ${
                  active
                    ? 'bg-heal-50/80 border-heal-300'
                    : done
                    ? 'bg-tealcare-50/70 border-tealcare-200'
                    : 'bg-slate-50 border-slate-200/70'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    done
                      ? 'bg-tealcare-600 text-white'
                      : active
                      ? 'bg-heal-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {done ? <CheckCircle2 className="w-4 h-4" /> : step.num}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">{step.title}</div>
                  <div className="text-[11px] text-slate-500 truncate">{step.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-sm text-rose-900">{errorMsg}</div>
        </div>
      )}

      {/* Step 1: Upload Zone & Sample Loaders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 heal-card p-6 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => !isExtracting && fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
              isDragging
                ? 'border-heal-500 bg-heal-50/70'
                : 'border-sky-200 bg-sky-50/30 hover:border-heal-400 hover:bg-sky-50/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file);
              }}
            />

            {isExtracting ? (
              <div className="space-y-3 py-4">
                <Loader2 className="w-10 h-10 text-heal-600 animate-spin mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900">
                    Extracting text in memory...
                  </p>
                  <p className="text-xs text-slate-500">
                    Running PDF text parsing or Sharp + Tesseract OCR. Scanned images may take a
                    few seconds.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-white border border-sky-100 text-heal-600 flex items-center justify-center mx-auto shadow-xs">
                  <UploadCloud className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-bold text-slate-900">
                    Drag & drop your medical report here, or click to browse
                  </p>
                  <p className="text-xs text-slate-500">
                    Supports <strong>PDF</strong>, <strong>JPG</strong>, and <strong>PNG</strong>{' '}
                    up to 10 MB. Processed in memory and never stored permanently.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-white border border-sky-100 text-slate-600">
                    <FileText className="w-3.5 h-3.5 text-heal-600" />
                    PDF Text Extraction
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-white border border-sky-100 text-slate-600">
                    <ImageIcon className="w-3.5 h-3.5 text-tealcare-600" />
                    Image OCR (Tesseract)
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Fictional Samples Sidebar Card */}
        <div className="heal-card p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900">Fictional Sample Reports</h2>
          <p className="text-xs text-slate-500">
            Load a safe fictional sample to test the review and AI explanation workflow right
            away.
          </p>
          <div className="space-y-2">
            {FICTIONAL_SAMPLE_REPORTS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleLoadSample(sample)}
                className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-heal-300 hover:bg-heal-50/40 transition-colors"
              >
                <div className="text-xs font-bold text-slate-900">{sample.title}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{sample.category}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Step 2: Extracted Text Review Panel */}
      {(uploadMeta || reviewedText) && (
        <section className="heal-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-tealcare-50 text-tealcare-600 flex items-center justify-center shrink-0">
                <FileSearch className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Review Extracted Information Before AI Analysis
                </h2>
                <p className="text-xs text-slate-500">
                  {uploadMeta?.fileName || 'Custom Report Text'} •{' '}
                  <span className="font-medium text-slate-700">
                    {uploadMeta?.extractionMethod || 'manual'}
                  </span>
                  {uploadMeta?.pageCount ? ` • ${uploadMeta.pageCount} page(s)` : ''}
                  {typeof uploadMeta?.ocrConfidence === 'number'
                    ? ` • OCR Confidence: ${uploadMeta.ocrConfidence}%`
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-medium text-slate-700">
                {reviewedText.length} chars
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-medium text-slate-700">
                {reviewedText ? reviewedText.split('\n').length : 0} lines
              </span>
            </div>
          </div>

          {uploadMeta?.warning && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{uploadMeta.warning}</span>
            </div>
          )}

          <div className="space-y-2">
            <label
              htmlFor="reviewed-report-text"
              className="block text-xs font-semibold text-slate-700"
            >
              Extracted Report Text (editable — you may remove personal identifiers or fix any OCR
              typos before analysis)
            </label>
            <textarea
              id="reviewed-report-text"
              rows={9}
              value={reviewedText}
              onChange={(e) => setReviewedText(e.target.value)}
              placeholder="Extracted report text will appear here. You may also paste fictional sample report text to review..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-4 font-mono text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-heal-500 focus:bg-white transition-colors"
            />
          </div>

          {/* Consent & Action Bar */}
          <div className="rounded-xl bg-sky-50/70 border border-sky-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm text-slate-700">
              <input
                type="checkbox"
                checked={consentConfirmed}
                onChange={(e) => setConsentConfirmed(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-heal-600 focus:ring-heal-500"
              />
              <span>
                I confirm that I have reviewed this text (and removed any sensitive personal details
                if needed), understand this is <strong>educational information only</strong>, and
                consent to sending it to the AI explanation service.
              </span>
            </label>

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzing || !reviewedText.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-heal-600 to-tealcare-600 hover:from-heal-700 hover:to-tealcare-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm shadow-sm shrink-0 transition-all"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing with AI...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Explain Report with AI
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {/* Step 3: Structured AI Explanation Output */}
      {analysisResult && (
        <section className="space-y-6">
          {analysisResult.emergencyAlert && (
            <EmergencyAlertBanner
              category={analysisResult.emergencyAlert.category}
              message={analysisResult.emergencyAlert.message}
            />
          )}

          {/* Legend distinguishing Reported Values vs AI Explanations */}
          <div className="rounded-2xl border border-tealcare-200 bg-tealcare-50/60 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-800">
              <ClipboardCheck className="w-5 h-5 text-tealcare-700 shrink-0" />
              <span>
                <strong>Transparency Guide:</strong> Exact measurements come strictly from your
                reviewed document; plain-English notes are{' '}
                <span className="font-semibold text-heal-700">AI-generated educational context</span>.
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-semibold">
              <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700">
                Document Data
              </span>
              <span className="px-2.5 py-1 rounded-full bg-heal-100 border border-heal-200 text-heal-800">
                AI Educational Explanation
              </span>
            </div>
          </div>

          {/* Plain-English Summary */}
          <div className="heal-card p-6 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-heal-50 text-heal-700 border border-heal-200">
                <Sparkles className="w-3.5 h-3.5" />
                AI Educational Summary
              </span>
              <span className="text-xs text-slate-500">
                {analysisResult.analysis?.reportOverview?.documentType || 'Medical Report'} • Model:{' '}
                {analysisResult.analysis?.modelUsed}
              </span>
            </div>
            <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
              {analysisResult.analysis?.plainEnglishSummary}
            </p>
          </div>

          {/* Reported Values vs Educational Explanation Breakdown */}
          <div className="heal-card p-6 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Reported Measurements & Plain-English Explanations
              </h3>
              <p className="text-xs text-slate-500">
                Reported numbers and reference ranges are preserved as stated in the report. When
                a range was not printed in the document, HEALGEN marks it as not specified.
              </p>
            </div>

            {analysisResult.analysis?.reportedItems?.length > 0 ? (
              <div className="space-y-3">
                {analysisResult.analysis.reportedItems.map((item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="rounded-2xl border border-sky-100 overflow-hidden grid grid-cols-1 lg:grid-cols-12"
                  >
                    {/* Left: Reported Data from Document */}
                    <div className="lg:col-span-5 bg-slate-50/90 p-4 border-b lg:border-b-0 lg:border-r border-sky-100 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                          From Report
                        </span>
                        {item.reportStatus && item.reportStatus !== 'Not specified' && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-heal-800">
                            {item.reportStatus}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">{item.name}</h4>
                      <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                        <div className="p-2.5 rounded-lg bg-white border border-slate-200/80">
                          <div className="text-[10px] uppercase text-slate-400 font-semibold">
                            Reported Value
                          </div>
                          <div className="font-bold text-slate-900 mt-0.5">
                            {item.reportedValue}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white border border-slate-200/80">
                          <div className="text-[10px] uppercase text-slate-400 font-semibold">
                            Report Ref. Range
                          </div>
                          <div className="font-semibold text-slate-700 mt-0.5">
                            {item.referenceRange || 'Not specified in report'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right: AI Educational Explanation */}
                    <div className="lg:col-span-7 bg-white p-4 space-y-2">
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-heal-50 border border-heal-100 text-heal-700">
                        AI Educational Explanation
                      </span>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {item.simpleExplanation}
                      </p>
                      {item.medicalTerminologyNote && (
                        <p className="text-xs text-tealcare-700 bg-tealcare-50/70 border border-tealcare-100 rounded-lg px-3 py-2">
                          <strong>Terminology note:</strong> {item.medicalTerminologyNote}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                No structured numeric lab rows were detected in the supplied text. Review the
                plain-English summary and terminology notes for context.
              </p>
            )}
          </div>

          {/* 3-Column Secondary Insights: Terminology, Missing Info, Doctor Questions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Terminology Glossary */}
            <div className="heal-card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4.5 h-4.5 text-tealcare-600" />
                <h3 className="text-base font-bold text-slate-900">Key Terms in Report</h3>
              </div>
              {analysisResult.analysis?.terminologyGlossary?.length > 0 ? (
                <div className="space-y-2.5">
                  {analysisResult.analysis.terminologyGlossary.map((entry, idx) => (
                    <div
                      key={`${entry.term}-${idx}`}
                      className="p-3 rounded-xl bg-sky-50/50 border border-sky-100 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{entry.term}</span>
                        {onAskAboutTerm && (
                          <button
                            type="button"
                            onClick={() => onAskAboutTerm(entry.term)}
                            className="text-[11px] font-semibold text-heal-600 hover:underline shrink-0"
                          >
                            Deep Explain
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{entry.meaning}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No extra terminology notes listed.</p>
              )}
            </div>

            {/* Missing or Unclear Info */}
            <div className="heal-card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4.5 h-4.5 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900">Missing or Unclear Info</h3>
              </div>
              {analysisResult.analysis?.missingOrUnclear?.length > 0 ? (
                <ul className="space-y-2">
                  {analysisResult.analysis.missingOrUnclear.map((note, idx) => (
                    <li
                      key={idx}
                      className="p-3 rounded-xl bg-amber-50/70 border border-amber-100 text-xs text-amber-950 leading-relaxed"
                    >
                      {note}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">
                  No missing units or unclear OCR segments were flagged.
                </p>
              )}
            </div>

            {/* Questions for Doctor */}
            <div className="heal-card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4.5 h-4.5 text-heal-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Questions for Your Doctor
                </h3>
              </div>
              {analysisResult.analysis?.questionsForDoctor?.length > 0 ? (
                <ul className="space-y-2">
                  {analysisResult.analysis.questionsForDoctor.map((q, idx) => (
                    <li
                      key={idx}
                      className="p-3 rounded-xl bg-tealcare-50/60 border border-tealcare-100 text-xs text-slate-700 leading-relaxed"
                    >
                      {q}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">
                  Consider asking your clinician what these values mean in the context of your
                  personal health history.
                </p>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
